import mongoose from 'mongoose';

const userMemorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['weak', 'improving', 'strong', 'needs_review'],
      default: 'needs_review',
    },
    notes: {
      type: String,
      default: '',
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

// One memory document per user + topic so updates overwrite old mastery state cleanly
userMemorySchema.index({ userId: 1, topic: 1 }, { unique: true });

const UserMemory = mongoose.model('UserMemory', userMemorySchema);

export default UserMemory;
