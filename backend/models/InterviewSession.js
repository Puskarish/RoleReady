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
    createdAt: {
      type: Date,
      default: Date.now,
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
      type: [mongoose.Schema.Types.Mixed],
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
