import { PDFParse } from 'pdf-parse';

const PDF_MAGIC_BYTES = '%PDF-';
const MAX_PDF_PAGES = Number(process.env.MAX_PDF_PAGES) || 15;

function normalizeExtractedText(rawText = '') {
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function hasPdfMagicBytes(buffer) {
  if (buffer.length < PDF_MAGIC_BYTES.length) return false;
  return buffer.subarray(0, PDF_MAGIC_BYTES.length).toString('ascii') === PDF_MAGIC_BYTES;
}

/**
 * Extracts and cleans plain text from an in-memory PDF Buffer using pdf-parse v2.
 * Includes lightweight guardrails: %PDF- magic-byte check and maxPages cap.
 */
export async function extractTextFromPdf(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error('Uploaded PDF buffer is empty.');
    err.statusCode = 400;
    throw err;
  }

  // Reject spoofed Content-Type headers before invoking PDF.js
  if (!hasPdfMagicBytes(buffer)) {
    const err = new Error('Invalid file signature. Uploaded file is not a real PDF.');
    err.statusCode = 400;
    throw err;
  }

  const parser = new PDFParse({ data: buffer });

  try {
    const info = await parser.getInfo();
    const pageCount = info.total || 0;

    if (pageCount > MAX_PDF_PAGES) {
      const err = new Error(
        `Resume PDF has ${pageCount} pages, which exceeds the ${MAX_PDF_PAGES}-page limit.`
      );
      err.statusCode = 400;
      throw err;
    }

    const result = await parser.getText();
    const cleanedText = normalizeExtractedText(result.text);

    if (!cleanedText) {
      const err = new Error(
        'Could not extract text from the PDF. Please upload a text-based PDF rather than a scanned image.'
      );
      err.statusCode = 400;
      throw err;
    }

    return {
      text: cleanedText,
      pageCount: result.total || pageCount,
    };
  } catch (error) {
    if (error.statusCode) throw error;
    const err = new Error(`Failed to parse PDF file: ${error.message}`);
    err.statusCode = 400;
    throw err;
  } finally {
    await parser.destroy();
  }
}
