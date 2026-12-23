import { Router } from 'express';
import { resumeUpload } from '../middleware/upload.js';
import { uploadSession } from '../controllers/sessionController.js';

const router = Router();

router.post('/upload', resumeUpload.single('resume'), uploadSession);

export default router;
