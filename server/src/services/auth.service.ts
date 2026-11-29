import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { RefreshToken } from '../models/RefreshToken.js';
import { User, type UserDoc } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateRefreshToken,
  hashToken,
  refreshTokenExpiry,
  signAccessToken,
} from '../utils/tokens.js';

export interface AuthResult {
  user: UserDoc;
  accessToken: string;
  refreshToken: string;
}

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

async function issueTokens(user: UserDoc): Promise<AuthResult> {
  const refreshToken = generateRefreshToken();
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: refreshTokenExpiry(),
  });
  const accessToken = signAccessToken({ sub: user.id as string, role: user.role });
  return { user, accessToken, refreshToken };
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.isActive) throw new ApiError(401, 'Invalid email or password');
  return issueTokens(user);
}

export async function refresh(rawToken: string | undefined): Promise<AuthResult> {
  if (!rawToken) throw new ApiError(401, 'Invalid refresh token');

  // Atomic delete: a token can be used exactly once (rotation).
  const record = await RefreshToken.findOneAndDelete({
    tokenHash: hashToken(rawToken),
    expiresAt: { $gt: new Date() },
  });
  if (!record) throw new ApiError(401, 'Invalid refresh token');

  const user = await User.findById(record.user);
  if (!user || !user.isActive) throw new ApiError(401, 'Invalid refresh token');

  return issueTokens(user);
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  await RefreshToken.deleteOne({ tokenHash: hashToken(rawToken) });
}

export async function revokeAllForUser(userId: Types.ObjectId | string): Promise<void> {
  await RefreshToken.deleteMany({ user: userId });
}

/** Current user for /me. Deactivated or deleted users are treated as unauthenticated. */
export async function getActiveUser(id: string): Promise<UserDoc> {
  const user = await User.findById(id);
  if (!user || !user.isActive) throw new ApiError(401, 'Authentication required');
  return user;
}
