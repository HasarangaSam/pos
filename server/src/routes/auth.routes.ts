import { Router } from 'express';
import * as ctrl from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema } from '../validators/auth.validator.js';

export const authRoutes = Router();

authRoutes.post('/login', validate({ body: loginSchema }), ctrl.login);
authRoutes.post('/refresh', ctrl.refresh);
authRoutes.post('/logout', ctrl.logout);
authRoutes.get('/me', requireAuth, ctrl.me);
