import { Router } from "express";
import { uploadResume } from "../middleware/upload.js";
import { uploadSession } from "../controllers/sessionController.js";

const router = Router();

router.post("/upload", uploadResume.single("resume"), uploadSession);

export default router;
