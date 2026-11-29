import bcrypt from 'bcryptjs';
import { User, type UserDoc } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateUserInput, UpdateUserInput } from '../validators/user.validator.js';
import { revokeAllForUser } from './auth.service.js';

const BCRYPT_COST = 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function list(): Promise<UserDoc[]> {
  return User.find().sort({ createdAt: 1 });
}

export async function create(input: CreateUserInput): Promise<UserDoc> {
  const { password, ...rest } = input;
  return User.create({ ...rest, passwordHash: await hashPassword(password) });
}

export async function update(
  actorId: string,
  id: string,
  input: UpdateUserInput,
): Promise<UserDoc> {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found');

  if (actorId === id) {
    if (input.isActive === false) throw new ApiError(400, 'You cannot deactivate yourself');
    if (input.role !== undefined && input.role !== user.role) {
      throw new ApiError(400, 'You cannot change your own role');
    }
  }

  user.set(input);
  await user.save();

  // A deactivated user loses all sessions immediately.
  if (input.isActive === false) await revokeAllForUser(user._id);
  return user;
}

export async function resetPassword(id: string, password: string): Promise<void> {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  user.passwordHash = await hashPassword(password);
  await user.save();
  await revokeAllForUser(user._id);
}
