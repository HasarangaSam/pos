import { Router } from 'express';
import * as ctrl from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
} from '../validators/user.validator.js';

export const userRoutes = Router();

userRoutes.use(requireAuth, requireRole('admin'));

userRoutes.get('/', ctrl.listUsers);
userRoutes.post('/', validate({ body: createUserSchema }), ctrl.createUser);
userRoutes.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateUserSchema }),
  ctrl.updateUser,
);
userRoutes.patch(
  '/:id/password',
  validate({ params: idParamSchema, body: resetPasswordSchema }),
  ctrl.resetPassword,
);
