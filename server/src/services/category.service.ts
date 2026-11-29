import { Category, type CategoryDoc } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validator.js';

export async function list(): Promise<CategoryDoc[]> {
  return Category.find().sort({ name: 1 });
}

export async function create(input: CreateCategoryInput): Promise<CategoryDoc> {
  return Category.create(input);
}

export async function update(id: string, input: UpdateCategoryInput): Promise<CategoryDoc> {
  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, 'Category not found');
  category.set(input);
  await category.save();
  return category;
}

export async function remove(id: string): Promise<void> {
  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, 'Category not found');
  // Includes soft-deleted products: they still reference the category.
  if (await Product.exists({ category: category._id })) {
    throw new ApiError(409, 'Category is used by one or more products');
  }
  await category.deleteOne();
}
