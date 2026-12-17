import fs from 'fs/promises';
import path from 'path';
import { getUploadsRoot } from '../services/storageService.js';

/**
 * Generate a valid minimal single-page PDF file for seeded resumes, offer letters, and certificates.
 */
export const createSamplePdfFile = async (folder, filename, lines = []) => {
  const safeText = (str) =>
    String(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/[^\x20-\x7E]/g, ' ');

  const textOps = lines
    .map((line, idx) => {
      const y = 740 - idx * 24;
      const fontSize = idx === 0 ? 16 : 11;
      return `BT /F1 ${fontSize} Tf 50 ${y} Td (${safeText(line)}) Tj ET`;
    })
    .join('\n');

  const streamContent = textOps;
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(streamContent, 'utf8')} >> stream\n${streamContent}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const buffer = Buffer.from(pdf, 'utf8');
  const dir = path.join(getUploadsRoot(), folder);
  await fs.mkdir(dir, { recursive: true });
  const absPath = path.join(dir, filename);
  await fs.writeFile(absPath, buffer);

  const relativePath = `${folder}/${filename}`;
  return {
    url: `/api/files/private/${relativePath}`,
    publicId: '',
    localPath: relativePath,
    originalName: filename,
    mimeType: 'application/pdf',
    size: buffer.length
  };
};
