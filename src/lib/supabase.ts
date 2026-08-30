import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UploadSessionStatus = 'pending' | 'uploaded' | 'expired' | 'cancelled';

export interface UploadSession {
  id: string;
  status: UploadSessionStatus;
  file_name: string | null;
  file_type: string | null;
  file_size: number | null;
  file_path: string | null;
  page_count: number | null;
  created_at: string;
  expires_at: string;
  updated_at: string;
}

export const MAX_FILE_SIZE = 20 * 1024 * 1024;

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export async function createUploadSession(): Promise<UploadSession | null> {
  const { data, error } = await supabase
    .from('upload_sessions')
    .insert({})
    .select()
    .maybeSingle();
  if (error) {
    console.error('Failed to create upload session:', error.message);
    return null;
  }
  return data as UploadSession;
}

export async function getUploadSession(sessionId: string): Promise<UploadSession | null> {
  const { data, error } = await supabase
    .from('upload_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();
  if (error) {
    console.error('Failed to fetch upload session:', error.message);
    return null;
  }
  return data as UploadSession;
}

export async function cancelUploadSession(sessionId: string): Promise<void> {
  await supabase
    .from('upload_sessions')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', sessionId);
}

export async function uploadSessionFile(sessionId: string, file: File): Promise<UploadSession | null> {
  if (!isPdfFile(file)) return null;
  if (file.size > MAX_FILE_SIZE) return null;

  const filePath = `${sessionId}/${file.name}`;
  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(filePath, file, { upsert: true });

  if (uploadError) {
    console.error('Failed to upload file:', uploadError.message);
    return null;
  }

  const { data, error } = await supabase
    .from('upload_sessions')
    .update({
      status: 'uploaded',
      file_name: file.name,
      file_type: file.type || 'application/pdf',
      file_size: file.size,
      file_path: filePath,
      updated_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .select()
    .maybeSingle();

  if (error) {
    console.error('Failed to update upload session:', error.message);
    return null;
  }
  return data as UploadSession;
}

export async function downloadSessionFile(filePath: string): Promise<Blob | null> {
  const { data, error } = await supabase.storage
    .from('documents')
    .download(filePath);
  if (error) {
    console.error('Failed to download file:', error.message);
    return null;
  }
  return data;
}

export async function deleteUploadSession(sessionId: string, filePath: string | null): Promise<void> {
  if (filePath) {
    await supabase.storage.from('documents').remove([filePath]);
  }
  await supabase.from('upload_sessions').delete().eq('id', sessionId);
}

export function getMobileUploadUrl(sessionId: string): string {
  // Always generate the QR for the site currently running the kiosk.
  // This removes the old Bolt-hosted URL and keeps the QR valid after
  // deploying the same build to Vercel or another host.
  const baseUrl = import.meta.env.VITE_PUBLIC_APP_URL?.trim() || window.location.origin;
  return `${baseUrl.replace(/\/$/, '')}/#/mobile-upload/${encodeURIComponent(sessionId)}`;
}
