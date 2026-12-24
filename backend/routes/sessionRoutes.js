import { Router } from 'express';
import { uploadRateLimiter } from '../middleware/rateLimiter.js';
import { resumeUpload } from '../middleware/upload.js';
import { uploadSession } from '../controllers/sessionController.js';

const router = Router();

// Rate limiter runs BEFORE multer so blocked requests never buffer PDFs into RAM
router.post('/upload', uploadRateLimiter, resumeUpload.single('resume'), uploadSession);

export default router;
