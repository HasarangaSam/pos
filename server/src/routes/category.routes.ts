import { Router } from 'express';
import * as ctrl from '../controllers/category.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';
import { idParamSchema } from '../validators/common.js';

export const categoryRoutes = Router();

categoryRoutes.use(requireAuth);

categoryRoutes.get('/', ctrl.listCategories);
categoryRoutes.post(
  '/',
  requireRole('admin'),
  validate({ body: createCategorySchema }),
  ctrl.createCategory,
);
categoryRoutes.patch(
  '/:id',
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateCategorySchema }),
  ctrl.updateCategory,
);
categoryRoutes.delete(
  '/:id',
  requireRole('admin'),
  validate({ params: idParamSchema }),
  ctrl.deleteCategory,
);
