import type { Request, Response } from 'express';
import * as userService from '../services/user.service.js';
import type { IdParam } from '../validators/common.js';
import type {
  CreateUserInput,
  ResetPasswordInput,
  UpdateUserInput,
} from '../validators/user.validator.js';

export const listUsers = async (_req: Request, res: Response) => {
  res.json({ users: await userService.list() });
};

export const createUser = async (req: Request, res: Response) => {
  const user = await userService.create(req.body as CreateUserInput);
  res.status(201).json({ user });
};

export const updateUser = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  const user = await userService.update(req.user!.id, id, req.body as UpdateUserInput);
  res.json({ user });
};

export const resetPassword = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  await userService.resetPassword(id, (req.body as ResetPasswordInput).password);
  res.status(204).end();
};
