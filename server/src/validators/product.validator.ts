import { z } from 'zod';
import { objectId } from './common.js';

// Product bodies may arrive as multipart form fields (all strings) or JSON,
// so numbers are coerced and booleans accept both `true` and `"true"`.
const name = z.string().trim().min(1).max(200);
const sku = z.string().trim().toUpperCase().min(1).max(50);
/** Integer cents. */
const cents = z.coerce.number().int().min(0).max(1_000_000_000);
const stock = z.coerce.number().int().min(0).max(1_000_000);
const bool = z.union([z.boolean(), z.stringbool()]);

export const createProductSchema = z
  .object({
    name,
    sku,
    category: objectId,
    price: cents,
    stock: stock.default(0),
    isActive: bool.optional(),
  })
  .strict();
export type CreateProductInput = z.infer<typeof createProductSchema>;

/** May be empty when only a new image is uploaded; the service checks that something changes. */
export const updateProductSchema = z
  .object({ name, sku, category: objectId, price: cents, stock, isActive: bool })
  .partial()
  .strict();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const listProductsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: objectId.optional(),
  includeInactive: z.stringbool().optional(),
});
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
