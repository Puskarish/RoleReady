import mongoose from "mongoose";
import { analyzeSkillGap } from "../agents/gapAnalysisAgent.js";
import InterviewSession from "../models/InterviewSession.js";
import { extractTextFromPDF } from "../utils/pdfExtractor.js";

/**
 * POST /api/sessions/upload
 * Accepts a resume PDF (field: "resume"), job description text ("jdText"),
 * and target role/company ("companyRole"), extracts resume text, runs
 * Agent 1 (Gap-Analysis Agent), and saves the InterviewSession in MongoDB.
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

    const trimmedCompanyRole = companyRole.trim();
    const trimmedJdText = jdText.trim();

    const skillGap = await analyzeSkillGap({
      companyRole: trimmedCompanyRole,
      resumeText,
      jdText: trimmedJdText,
    });

    const session = await InterviewSession.create({
      userId: validUserId,
      companyRole: trimmedCompanyRole,
      resumeText,
      jdText: trimmedJdText,
      skillGap,
      status: "uploaded",
    });

    return res.status(201).json({
      success: true,
      message: "Resume ingested and skill gap analysis completed.",
      sessionId: session._id,
      skillGap: session.skillGap,
      data: {
        sessionId: session._id,
        companyRole: session.companyRole,
        resumePages: numPages,
        resumeCharCount: resumeText.length,
        jdCharCount: session.jdText.length,
        skillGap: session.skillGap,
        status: session.status,
        createdAt: session.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
