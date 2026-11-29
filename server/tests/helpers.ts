import type { Express } from 'express';
import request from 'supertest';
import { User } from '../src/models/User.js';
import type { Role } from '../src/models/User.js';
import { hashPassword } from '../src/services/user.service.js';

export const PASSWORD = 'password123';

export async function createUser(
  overrides: Partial<{ name: string; email: string; role: Role; isActive: boolean }> = {},
) {
  return User.create({
    name: overrides.name ?? 'Test User',
    email: overrides.email ?? `user${Math.random().toString(36).slice(2)}@test.com`,
    role: overrides.role ?? 'cashier',
    isActive: overrides.isActive ?? true,
    passwordHash: await hashPassword(PASSWORD),
  });
}

/** Creates a user of the given role and logs in. Returns the access token and `rt` cookie. */
export async function loginAs(app: Express, role: Role = 'admin') {
  const user = await createUser({ role, email: `${role}${Math.random().toString(36).slice(2)}@test.com` });
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  return { user, token: res.body.accessToken as string, cookie: getRtCookie(res.headers) };
}

/** Extracts the `rt=...` pair from Set-Cookie headers. */
export function getRtCookie(headers: Record<string, unknown>): string | undefined {
  const raw = headers['set-cookie'];
  const list = Array.isArray(raw) ? (raw as string[]) : typeof raw === 'string' ? [raw] : [];
  return list.find((c) => c.startsWith('rt='))?.split(';')[0];
}
