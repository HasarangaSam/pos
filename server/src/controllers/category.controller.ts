import type { Request, Response } from 'express';
import * as categoryService from '../services/category.service.js';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validator.js';
import type { IdParam } from '../validators/common.js';

export const listCategories = async (_req: Request, res: Response) => {
  res.json({ categories: await categoryService.list() });
};

export const createCategory = async (req: Request, res: Response) => {
  const category = await categoryService.create(req.body as CreateCategoryInput);
  res.status(201).json({ category });
};

export const updateCategory = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  const category = await categoryService.update(id, req.body as UpdateCategoryInput);
  res.json({ category });
};

export const deleteCategory = async (req: Request, res: Response) => {
  const { id } = req.params as IdParam;
  await categoryService.remove(id);
  res.status(204).end();
};
