import type { Request, Response } from 'express';
import * as authService from '../services/auth.service.js';
import {
  clearRefreshCookieOptions,
  REFRESH_COOKIE,
  refreshCookieOptions,
} from '../utils/tokens.js';
import type { LoginInput } from '../validators/auth.validator.js';

function readRefreshCookie(req: Request): string | undefined {
  const value: unknown = req.cookies?.[REFRESH_COOKIE];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function sendAuth(res: Response, result: authService.AuthResult) {
  res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions());
  res.json({ accessToken: result.accessToken, user: result.user });
}

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginInput;
  sendAuth(res, await authService.login(email, password));
};

export const refresh = async (req: Request, res: Response) => {
  sendAuth(res, await authService.refresh(readRefreshCookie(req)));
};

export const logout = async (req: Request, res: Response) => {
  await authService.logout(readRefreshCookie(req));
  res.clearCookie(REFRESH_COOKIE, clearRefreshCookieOptions());
  res.status(204).end();
};

export const me = async (req: Request, res: Response) => {
  const user = await authService.getActiveUser(req.user!.id);
  res.json({ user });
};
