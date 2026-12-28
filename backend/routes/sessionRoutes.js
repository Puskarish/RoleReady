import { Router } from 'express';
import {
  aiActionRateLimiter,
  uploadRateLimiter,
} from '../middleware/rateLimiter.js';
import { resumeUpload } from '../middleware/upload.js';
import {
  chatInterviewSession,
  generateSessionQuestions,
  uploadSession,
} from '../controllers/sessionController.js';

const router = Router();

// Rate limiter runs BEFORE multer so blocked requests never buffer PDFs into RAM
router.post('/upload', uploadRateLimiter, resumeUpload.single('resume'), uploadSession);
router.post('/:sessionId/generate-questions', aiActionRateLimiter, generateSessionQuestions);
router.post('/:sessionId/chat', aiActionRateLimiter, chatInterviewSession);

export default router;
