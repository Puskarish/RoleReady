import multer from 'multer';

const MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function pdfFileFilter(_req, file, cb) {
  if (file.mimetype === 'application/pdf') {
    return cb(null, true);
  }

  const err = new Error('Only PDF files are allowed for resume upload.');
  err.statusCode = 400;
  return cb(err, false);
}

export const resumeUpload = multer({
  storage,
  limits: {
    fileSize: MAX_PDF_SIZE_BYTES,
  },
  fileFilter: pdfFileFilter,
});
