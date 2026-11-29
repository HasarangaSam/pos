import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { hashPassword } from '../services/user.service.js';

async function seed(): Promise<void> {
  const { SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = env;
  if (!SEED_ADMIN_NAME || !SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    throw new Error('Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env');
  }

  await connectDB(env.MONGODB_URI);
  try {
    const email = SEED_ADMIN_EMAIL.toLowerCase().trim();
    if (await User.exists({ email })) {
      console.log(`Admin ${email} already exists. Nothing to do.`);
      return;
    }
    await User.create({
      name: SEED_ADMIN_NAME,
      email,
      passwordHash: await hashPassword(SEED_ADMIN_PASSWORD),
      role: 'admin',
    });
    console.log(`Created admin ${email}.`);
  } finally {
    await disconnectDB();
  }
}

seed().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
