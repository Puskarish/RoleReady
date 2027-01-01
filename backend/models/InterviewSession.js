import mongoose from 'mongoose';

const transcriptMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    questionIndex: {
      type: Number,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const questionItemSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
    },
    questionText: {
      type: String,
      trim: true,
    },
    // Kept for backwards compatibility with older sessions saved before the 10-Q upgrade
    question: {
      type: String,
      trim: true,
    },
    topic: {
      type: String,
      trim: true,
    },
    subTopic: {
      type: String,
      trim: true,
      default: null,
    },
    category: {
      type: String,
      enum: [
        'fundamentals',
        'resume_project',
        'domain_logic',
        'jd_gap',
        'scenario_case',
      ],
      default: 'fundamentals',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    rationale: {
      type: String,
      trim: true,
      default: '',
    },
    expectedRubric: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    companyRole: {
      type: String,
      required: [true, 'Target company or role is required'],
      trim: true,
    },
    roleTrack: {
      type: String,
      trim: true,
      default: null,
    },
    experienceLevel: {
      type: String,
      trim: true,
      default: 'Fresher / Intern',
    },
    corePillars: {
      type: [String],
      default: [],
    },
    resumeText: {
      type: String,
      required: [true, 'Resume text is required'],
    },
    jdText: {
      type: String,
      required: [true, 'Job description text is required'],
    },
    skillGap: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    questions: {
      type: [questionItemSchema],
      default: [],
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
      min: 0,
    },
    followUpCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isSessionComplete: {
      type: Boolean,
      default: false,
    },
    transcript: {
      type: [transcriptMessageSchema],
      default: [],
    },
    finalReport: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    tokenStats: {
      resumeTokens: { type: Number, default: 0 },
      jdTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
      maxTokenBudget: { type: Number, default: 0 },
      wasTrimmed: { type: Boolean, default: false },
      warning: { type: String, default: null },
    },
  },
  {
    timestamps: true,
  }
);

const InterviewSession = mongoose.model(
  'InterviewSession',
  interviewSessionSchema
);

export default InterviewSession;
