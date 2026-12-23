import { PDFParse } from 'pdf-parse';

function normalizeExtractedText(rawText = '') {
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extracts and cleans plain text from an in-memory PDF Buffer using pdf-parse v2.
 */
export async function extractTextFromPdf(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error('Uploaded PDF buffer is empty.');
    err.statusCode = 400;
    throw err;
  }

  const parser = new PDFParse({ data: buffer });

  try {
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
      pageCount: result.total || 0,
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
