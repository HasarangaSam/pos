import { Router } from 'express';
import * as ctrl from '../controllers/product.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from '../validators/product.validator.js';

export const productRoutes = Router();

productRoutes.use(requireAuth);

productRoutes.get('/', validate({ query: listProductsQuerySchema }), ctrl.listProducts);
productRoutes.get('/:id', validate({ params: idParamSchema }), ctrl.getProduct);
productRoutes.post(
  '/',
  requireRole('admin'),
  uploadSingleImage,
  validate({ body: createProductSchema }),
  ctrl.createProduct,
);
productRoutes.patch(
  '/:id',
  requireRole('admin'),
  uploadSingleImage,
  validate({ params: idParamSchema, body: updateProductSchema }),
  ctrl.updateProduct,
);
productRoutes.delete(
  '/:id',
  requireRole('admin'),
  validate({ params: idParamSchema }),
  ctrl.deleteProduct,
);
