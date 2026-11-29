import { z } from 'zod';

const name = z.string().trim().min(1).max(100);
const description = z.string().trim().max(500);

export const createCategorySchema = z.object({ name, description: description.optional() }).strict();
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z
  .object({ name, description })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field' });
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
