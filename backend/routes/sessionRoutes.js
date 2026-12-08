import { Router } from "express";
import {
  generateQuestions,
  uploadSession,
} from "../controllers/sessionController.js";
import { uploadResume } from "../middleware/upload.js";

const router = Router();

router.post("/upload", uploadResume.single("resume"), uploadSession);
router.post("/:sessionId/generate-questions", generateQuestions);

export default router;
