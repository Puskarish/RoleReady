import { Router } from 'express';
import { supportRateLimiter } from '../middleware/rateLimiter.js';
import { createSupportTicket } from '../controllers/supportController.js';

const router = Router();

router.post('/', supportRateLimiter, createSupportTicket);

export default router;
