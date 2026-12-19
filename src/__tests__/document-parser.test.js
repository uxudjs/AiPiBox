// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as XLSX from 'xlsx';
import { parseDocument } from '../services/documentParser';

vi.mock('../i18n', () => ({ useI18nStore: { getState: () => ({ t: key => key }) } }));
vi.mock('../services/logger', () => ({ logger: { info() {}, error() {} } }));

// Vite's browser URL is not a filesystem path. Use the exact installed module in Node.
const resolve = createRequire(import.meta.url).resolve;
GlobalWorkerOptions.workerSrc = pathToFileURL(resolve('pdfjs-dist/legacy/build/pdf.worker.min.mjs')).href;

function samplePdf() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    ...[5, 6].map(id => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents ${id} 0 R /Resources << /Font << /F1 7 0 R >> >> >>`),
    ...['First', 'Second'].map(text => {
      const content = `BT /F1 12 Tf 15 120 Td (${text}) Tj ET`;
      return `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
    }),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  let pdf = '%PDF-1.4\n';
  let offsets = '0000000000 65535 f \n';
  objects.forEach((object, idx) => {
    offsets += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += `${idx + 1} 0 obj\n${object}\nendobj\n`;
  });
  return pdf + `xref\n0 8\n${offsets}trailer\n<< /Root 1 0 R /Size 8 >>\nstartxref\n${pdf.length}\n%%EOF`;
}

describe('local document parsing', () => {
  it('keeps page order and metadata', async () => {
    const file = new File([samplePdf()], 'sample.pdf', { type: 'application/pdf' });
    const result = await parseDocument(file);
    expect(result.text).toBe('--- Page 1 ---\nFirst\n\n--- Page 2 ---\nSecond\n\n');
    expect(result.metadata.pages).toBe(2);
    expect(result.metadata.fileName).toBe(file.name);
  });
  it('rejects a truncated PDF without changing worker URL', async () => {
    const before = GlobalWorkerOptions.workerSrc;
    await expect(parseDocument(new File(['%PDF-1.4'], 'broken.pdf'))).rejects.toThrow();
    expect(GlobalWorkerOptions.workerSrc).toBe(before);
  });
  it.each(['xls','xlsx'])('reads a Unicode %s workbook', async bookType => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['測試', 42]]), '工作表');
    const data = XLSX.write(book, { type: 'array', bookType });
    const result = await parseDocument(new File([data], 'sample.' + bookType));
    expect(result.text).toContain('測試,42');
  });
});
