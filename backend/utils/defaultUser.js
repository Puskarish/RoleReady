import User from '../models/User.js';

const DEFAULT_USER_EMAIL = 'workspace@roleready.local';
const DEFAULT_USER_NAME = 'RoleReady Learner';

let cachedDefaultUserId = null;

/**
 * Returns the persistent single-workspace User ID so Memory Bank and
 * cross-session tracking work cleanly before authentication is added.
 * Replace with req.user.id once login/signup auth is introduced.
 */
export async function getOrCreateDefaultUserId() {
  if (cachedDefaultUserId) {
    return cachedDefaultUserId;
  }

  const user = await User.findOneAndUpdate(
    { email: DEFAULT_USER_EMAIL },
    {
      $setOnInsert: {
        name: DEFAULT_USER_NAME,
        email: DEFAULT_USER_EMAIL,
        targetRole: 'Interview Prep',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
    .select('_id')
    .lean();

  cachedDefaultUserId = user._id;
  return cachedDefaultUserId;
}
