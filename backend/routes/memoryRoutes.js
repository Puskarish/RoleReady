import { Router } from 'express';
import { listUserMemory } from '../controllers/memoryController.js';

const router = Router();

router.get('/', listUserMemory);

export default router;
