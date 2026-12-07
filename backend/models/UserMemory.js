import mongoose from "mongoose";

/**
 * Long-term semantic/episodic memory per user and technical topic.
 * Kept separate from InterviewSession so agents can recall a candidate's
 * cross-session strengths and weaknesses without loading full transcripts.
 */
const userMemorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: [true, "Topic is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: ["weak", "improving", "strong"],
      default: "weak",
      required: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    lastTestedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One memory entry per (user, topic) pair so updates stay consolidated.
userMemorySchema.index({ userId: 1, topic: 1 }, { unique: true });

const UserMemory = mongoose.model("UserMemory", userMemorySchema);

export default UserMemory;
