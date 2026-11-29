import type { Request, Response } from 'express';
import * as productService from '../services/product.service.js';
import type { IdParam } from '../validators/common.js';
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from '../validators/product.validator.js';

export const listProducts = async (req: Request, res: Response) => {
  const query = res.locals.query as ListProductsQuery;
  res.json({ products: await productService.list(query, req.user!.role) });
};

export const getProduct = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  res.json({ product: await productService.getById(id, req.user!.role) });
};

export const createProduct = async (req: Request, res: Response) => {
  const product = await productService.create(req.body as CreateProductInput, req.file);
  res.status(201).json({ product });
};

export const updateProduct = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  const product = await productService.update(id, req.body as UpdateProductInput, req.file);
  res.json({ product });
};

export const deleteProduct = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  await productService.remove(id);
  res.status(204).end();
};
