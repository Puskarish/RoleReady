import { createRequire } from "module";

const require = createRequire(import.meta.url);
// Import lib/pdf-parse.js directly to avoid pdf-parse/index.js debug test-file side effects in ESM.
const pdfParse = require("pdf-parse/lib/pdf-parse.js");

/**
 * Extracts and normalizes plain text from a PDF buffer.
 * @param {Buffer} pdfBuffer - In-memory PDF file buffer from Multer.
 * @returns {Promise<{ text: string, numPages: number }>}
 */
export async function extractTextFromPDF(pdfBuffer) {
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
    const error = new Error("Uploaded PDF file is empty.");
    error.statusCode = 400;
    throw error;
  }

  const parsed = await pdfParse(pdfBuffer);
  const cleanedText = (parsed?.text || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleanedText) {
    const error = new Error(
      "Could not extract text from this PDF. Please upload a text-based PDF (not a scanned image)."
    );
    error.statusCode = 400;
    throw error;
  }

  return {
    text: cleanedText,
    numPages: parsed?.numpages || 1,
  };
}
