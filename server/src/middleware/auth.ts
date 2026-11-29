import type { RequestHandler } from 'express';
import type { Role } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  if (!token) throw new ApiError(401, 'Authentication required');

  try {
    const { sub, role } = verifyAccessToken(token);
    req.user = { id: sub, role };
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }
  next();
};

export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    if (!roles.includes(req.user.role)) throw new ApiError(403, 'Forbidden');
    next();
  };
}
