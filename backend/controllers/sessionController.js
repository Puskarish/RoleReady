import mongoose from "mongoose";
import InterviewSession from "../models/InterviewSession.js";
import { extractTextFromPDF } from "../utils/pdfExtractor.js";

/**
 * POST /api/sessions/upload
 * Accepts a resume PDF (field: "resume"), job description text ("jdText"),
 * and target role/company ("companyRole"), extracts resume text, and saves
 * a new InterviewSession in MongoDB.
 */
export const uploadSession = async (req, res, next) => {
  try {
    const { jdText, companyRole, userId } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Resume PDF file is required (form-data field: 'resume').",
      });
    }

    if (!companyRole || !companyRole.trim()) {
      return res.status(400).json({
        success: false,
        message: "Target company and role (companyRole) is required.",
      });
    }

    if (!jdText || !jdText.trim()) {
      return res.status(400).json({
        success: false,
        message: "Job description text (jdText) is required.",
      });
    }

    let validUserId = null;
    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid userId format.",
        });
      }
      validUserId = userId;
    }

    const { text: resumeText, numPages } = await extractTextFromPDF(
      req.file.buffer
    );

    const session = await InterviewSession.create({
      userId: validUserId,
      companyRole: companyRole.trim(),
      resumeText,
      jdText: jdText.trim(),
      status: "uploaded",
    });

    return res.status(201).json({
      success: true,
      message: "Resume and job description ingested successfully.",
      sessionId: session._id,
      data: {
        sessionId: session._id,
        companyRole: session.companyRole,
        resumePages: numPages,
        resumeCharCount: resumeText.length,
        jdCharCount: session.jdText.length,
        status: session.status,
        createdAt: session.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
