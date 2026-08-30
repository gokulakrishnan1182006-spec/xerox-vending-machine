/*
# Create upload sessions table and storage bucket

## Overview
Adds support for QR-code-based document upload from a mobile phone to the
Xerox Vending Machine kiosk. A session is created on the kiosk; the user scans
a QR code with their phone, opens a mobile upload page, and uploads a document
(PDF, JPG, or PNG). The kiosk polls the session and advances when the file
arrives. Sessions expire after 5 minutes. Files are stored privately and
deleted when the session is completed or cancelled.

## New Tables

### upload_sessions
Tracks a single document-upload session initiated at the kiosk.
- `id` (uuid, primary key) — unique session token used in the QR code URL
- `status` (text) — pending, uploaded, expired, cancelled
- `file_name` (text, nullable) — original file name once uploaded
- `file_type` (text, nullable) — MIME type of the uploaded file
- `file_size` (bigint, nullable) — size in bytes
- `file_path` (text, nullable) — path within the `documents` storage bucket
- `page_count` (integer, nullable) — number of pages if determinable
- `created_at` (timestamptz) — when the session was created
- `expires_at` (timestamptz) — 5 minutes after creation; used for expiry
- `updated_at` (timestamptz) — last status change

## Storage
- Creates a private storage bucket named `documents`.
- Storage policies allow anon + authenticated to upload (INSERT) and read
  (SELECT) objects, since this is a public kiosk with no sign-in.
- Object deletion is handled by the kiosk via the service role (not exposed
  to anon), so no DELETE policy is granted to anon.

## Security
- RLS enabled on `upload_sessions`.
- anon + authenticated have full CRUD on `upload_sessions` (single-tenant
  public kiosk).
- The `documents` storage bucket is private; access is controlled by policies.

## Important Notes
1. The QR code URL embeds the session `id` so the mobile page knows which
   session to upload to.
2. Sessions auto-expire after 5 minutes via the `expires_at` column; the
   kiosk UI checks this client-side and the mobile page rejects uploads to
   expired sessions.
3. File paths in the bucket use the session id as a prefix so files are
   isolated per session.
*/

CREATE TABLE IF NOT EXISTS upload_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'uploaded', 'expired', 'cancelled')),
  file_name text,
  file_type text,
  file_size bigint,
  file_path text,
  page_count integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '5 minutes'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_upload_sessions_status ON upload_sessions(status);
CREATE INDEX IF NOT EXISTS idx_upload_sessions_expires_at ON upload_sessions(expires_at);

ALTER TABLE upload_sessions ENABLE ROW LEVEL SECURITY;

-- upload_sessions policies (single-tenant, public kiosk)
DROP POLICY IF EXISTS "anon_select_upload_sessions" ON upload_sessions;
CREATE POLICY "anon_select_upload_sessions" ON upload_sessions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_upload_sessions" ON upload_sessions;
CREATE POLICY "anon_insert_upload_sessions" ON upload_sessions FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_upload_sessions" ON upload_sessions;
CREATE POLICY "anon_update_upload_sessions" ON upload_sessions FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_upload_sessions" ON upload_sessions;
CREATE POLICY "anon_delete_upload_sessions" ON upload_sessions FOR DELETE
  TO anon, authenticated USING (true);

-- Storage bucket for uploaded documents (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: allow anon + authenticated to upload and read
DROP POLICY IF EXISTS "anon_upload_documents" ON storage.objects;
CREATE POLICY "anon_upload_documents" ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'documents');

DROP POLICY IF EXISTS "anon_read_documents" ON storage.objects;
CREATE POLICY "anon_read_documents" ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'documents');
