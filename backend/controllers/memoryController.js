import mongoose from 'mongoose';
import UserMemory from '../models/UserMemory.js';

const VALID_STATUSES = new Set(['weak', 'improving', 'strong', 'needs_review']);
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

export async function listUserMemory(req, res) {
  const { userId, status, limit } = req.query;

  if (userId && !mongoose.Types.ObjectId.isValid(String(userId))) {
    return res.status(400).json({ error: 'Invalid userId format.' });
  }

  if (status && !VALID_STATUSES.has(String(status))) {
    return res.status(400).json({
      error: 'Invalid status filter. Use: weak, improving, strong, or needs_review.',
    });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot fetch user memory topics.',
    });
  }

  const filter = {};
  if (userId) filter.userId = new mongoose.Types.ObjectId(String(userId));
  if (status) filter.status = String(status);

  const parsedLimit = Math.min(
    Math.max(Number(limit) || DEFAULT_LIMIT, 1),
    MAX_LIMIT
  );

  const [memories, statusBreakdown] = await Promise.all([
    UserMemory.find(filter)
      .sort({ lastTestedAt: -1 })
      .limit(parsedLimit)
      .select('userId topic status notes lastTestedAt updatedAt')
      .lean(),
    UserMemory.aggregate([
      ...(userId ? [{ $match: { userId: new mongoose.Types.ObjectId(String(userId)) } }] : []),
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = {
    total: 0,
    weak: 0,
    improving: 0,
    strong: 0,
    needs_review: 0,
  };

  for (const row of statusBreakdown) {
    if (row._id && row._id in counts) {
      counts[row._id] = row.count;
      counts.total += row.count;
    }
  }

  return res.status(200).json({
    memories,
    counts,
  });
}
