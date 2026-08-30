#!/usr/bin/env node

/**
 * Xerox Vending Machine — Local Print Bridge
 *
 * This script runs on the vending machine PC and acts as the bridge between
 * the hosted web application and the physical printer.
 *
 * It listens on http://127.0.0.1:8765 and:
 *   1. Polls the Supabase database for print jobs with print_status = 'paid'
 *   2. Downloads the PDF from Supabase Storage (signed URL)
 *   3. Sends the PDF to the Windows default printer
 *   4. Reports the print status back to the edge function
 *
 * Requirements:
 *   - Node.js 18+
 *   - The Supabase URL and service role key must be set as environment variables
 *     (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
 *   - On Windows, the default printer is used. Install a PDF-capable printer
 *     driver (e.g. "Microsoft Print to PDF" or a physical printer).
 *
 * Usage:
 *   node print-bridge.js
 *
 * For production, run as a Windows service or via pm2:
 *   pm2 start print-bridge.js --name xerox-print-bridge
 */

import http from 'node:http';
import { exec } from 'node:child_process';
import { writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const PORT = 8765;
const HOST = '127.0.0.1';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/print-bridge`;
const POLL_INTERVAL_MS = 3000;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.');
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
};

async function fetchJson(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  const data = await response.json();
  return { ok: response.ok, data };
}

async function getPendingJobs() {
  const { ok, data } = await fetchJson(
    `${SUPABASE_URL}/rest/v1/print_jobs?print_status=eq.paid&select=id,file_path,file_name,copies,colour,page_count,total_pages`
  );
  if (!ok) {
    console.error('Failed to fetch pending jobs:', data);
    return [];
  }
  return data;
}

async function getSignedUrl(filePath) {
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/documents/${filePath}`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: 300 }),
  });
  const data = await response.json();
  if (!data.signedURL) return null;
  return `${SUPABASE_URL}/storage/v1/object/sign/documents/${filePath}?token=${data.signedURL.split('token=')[1] || ''}`;
}

async function downloadPdf(url, localPath) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(localPath, buffer);
}

async function printPdf(localPath, copies, colour) {
  const platform = process.platform;

  if (platform === 'win32') {
    // Windows: use SumatraPDF (recommended) or fall back to default printer
    // Download SumatraPDF from https://www.sumatrapdfreader.org/download
    // Place sumatraPDF.exe in the same directory or add to PATH
    return new Promise((resolve, reject) => {
      const sumatraPath = process.env.SUMATRA_PATH || 'sumatraPDF';
      const settings = colour ? '' : '-print-settings "color=false"';
      const cmd = `"${sumatraPath}" -print-to-default ${settings} -print-settings "copies=${copies}" "${localPath}"`;

      exec(cmd, (error, stdout, stderr) => {
        if (error) {
          console.error('Print command failed:', error.message);
          console.error('stderr:', stderr);
          // Fall back to default Windows print
          exec(`start /b "" "${localPath}"`, (err2) => {
            if (err2) reject(err2);
            else resolve();
          });
        } else {
          resolve();
        }
      });
    });
  } else if (platform === 'linux') {
    return new Promise((resolve, reject) => {
      const cmd = `lp -n ${copies} ${colour ? '' : '-o ColorModel=Gray'} "${localPath}"`;
      exec(cmd, (error, stdout, stderr) => {
        if (error) reject(error);
        else resolve();
      });
    });
  } else if (platform === 'darwin') {
    return new Promise((resolve, reject) => {
      const cmd = `lpr -# ${copies} "${localPath}"`;
      exec(cmd, (error, stdout, stderr) => {
        if (error) reject(error);
        else resolve();
      });
    });
  } else {
    throw new Error(`Unsupported platform: ${platform}`);
  }
}

async function updateJobStatus(jobId, printStatus, bridgeError = null) {
  const body = { printStatus };
  if (bridgeError) body.bridgeError = bridgeError;

  await fetchJson(`${EDGE_FUNCTION_URL}/jobs/${jobId}/update-status`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

async function processJob(job) {
  const { id: jobId, file_path: filePath, file_name: fileName, copies, colour } = job;
  console.log(`Processing job ${jobId}: ${fileName} (${copies} copies, ${colour ? 'colour' : 'B&W'})`);

  try {
    await updateJobStatus(jobId, 'printing');

    const signedUrl = await getSignedUrl(filePath);
    if (!signedUrl) {
      throw new Error('Could not generate signed URL for the document.');
    }

    const localPath = join(tmpdir(), `${jobId}.pdf`);
    await downloadPdf(signedUrl, localPath);
    console.log(`Downloaded PDF to ${localPath}`);

    await printPdf(localPath, copies, colour);
    console.log(`Print command completed for job ${jobId}`);

    await updateJobStatus(jobId, 'completed');
    console.log(`Job ${jobId} completed.`);

    if (existsSync(localPath)) {
      unlinkSync(localPath);
    }
  } catch (error) {
    console.error(`Job ${jobId} failed:`, error.message);
    await updateJobStatus(jobId, 'failed', error.message);
  }
}

async function pollLoop() {
  try {
    const jobs = await getPendingJobs();
    if (jobs.length > 0) {
      console.log(`Found ${jobs.length} pending print job(s).`);
      for (const job of jobs) {
        await processJob(job);
      }
    }
  } catch (error) {
    console.error('Poll error:', error.message);
  }
}

// HTTP server for health checks and manual testing
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', uptime: process.uptime() }));
    return;
  }

  if (req.url === '/print' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', async () => {
      try {
        const { jobId, documentUrl, copies, printType } = JSON.parse(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Job received. Polling will pick it up.', jobId }));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found. Use GET /health or POST /print.' }));
});

server.listen(PORT, HOST, () => {
  console.log(`Xerox Print Bridge running at http://${HOST}:${PORT}`);
  console.log(`Polling Supabase for print jobs every ${POLL_INTERVAL_MS / 1000}s...`);
  console.log('Press Ctrl+C to stop.');

  pollLoop();
  setInterval(pollLoop, POLL_INTERVAL_MS);
});
