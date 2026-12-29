import { Router } from 'express';
import {
  aiActionRateLimiter,
  uploadRateLimiter,
} from '../middleware/rateLimiter.js';
import { resumeUpload } from '../middleware/upload.js';
import {
  chatInterviewSession,
  chatInterviewSessionStream,
  generateSessionQuestions,
  getSessionById,
  listSessions,
  uploadSession,
} from '../controllers/sessionController.js';

const router = Router();

router.get('/', listSessions);
router.get('/:sessionId', getSessionById);

// Rate limiter runs BEFORE multer so blocked requests never buffer PDFs into RAM
router.post('/upload', uploadRateLimiter, resumeUpload.single('resume'), uploadSession);
router.post('/:sessionId/generate-questions', aiActionRateLimiter, generateSessionQuestions);
router.post('/:sessionId/chat', aiActionRateLimiter, chatInterviewSession);
router.post('/:sessionId/chat-stream', aiActionRateLimiter, chatInterviewSessionStream);

export default router;
