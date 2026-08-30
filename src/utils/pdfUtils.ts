import * as pdfjsLib from 'pdfjs-dist';
import type { UploadedDocument } from '@/types';

const workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

export async function processPdf(file: File): Promise<UploadedDocument> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    return {
      file,
      name: file.name,
      size: file.size,
      pages: 0,
      status: 'Error',
      error: 'Only PDF files are accepted.',
    };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages = pdf.numPages;

    return {
      file,
      name: file.name,
      size: file.size,
      pages,
      status: 'Ready to print',
    };
  } catch {
    return {
      file,
      name: file.name,
      size: file.size,
      pages: 0,
      status: 'Error',
      error: 'Could not read this PDF. The file may be corrupted.',
    };
  }
}
