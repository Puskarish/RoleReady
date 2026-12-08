import mongoose from "mongoose";

const expectedRubricSchema = new mongoose.Schema(
  {
    keyConcepts: { type: [String], default: [] },
    evaluationCriteria: { type: String, default: "" },
    commonPitfalls: { type: [String], default: [] },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    topic: { type: String, trim: true, default: "" },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    expectedConcepts: { type: [String], default: [] },
    expectedRubric: { type: expectedRubricSchema, default: null },
  },
  { _id: true }
);

const transcriptEntrySchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["interviewer", "candidate", "system"],
      required: true,
    },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

/**
 * Stores a single end-to-end interview preparation session, from
 * uploaded resume & JD through generated questions, transcript, and final report.
 */
const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
      index: true,
    },
    companyRole: {
      type: String,
      required: [true, "Target company and role is required"],
      trim: true,
    },
    resumeText: {
      type: String,
      required: [true, "Extracted resume text is required"],
    },
    jdText: {
      type: String,
      required: [true, "Job description text is required"],
    },
    skillGap: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    transcript: {
      type: [transcriptEntrySchema],
      default: [],
    },
    finalReport: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    status: {
      type: String,
      enum: ["uploaded", "analyzing", "in_progress", "completed"],
      default: "uploaded",
    },
  },
  {
    timestamps: true,
  }
);

const InterviewSession = mongoose.model(
  "InterviewSession",
  interviewSessionSchema
);

export default InterviewSession;
