import type { QueryFilter } from 'mongoose';
import { deleteImage, uploadImage, type UploadedImage } from '../config/cloudinary.js';
import { Category } from '../models/Category.js';
import type { Role } from '../models/User.js';
import { Product, type ProductAttrs, type ProductDoc } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from '../validators/product.validator.js';

export interface ImageFile {
  buffer: Buffer;
}

/** Responses carry `category` as `{ id, name }`. */
const CATEGORY_POPULATE = { path: 'category', select: 'name' } as const;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function assertCategoryExists(id: string): Promise<void> {
  if (!(await Category.exists({ _id: id }))) throw new ApiError(400, 'Category does not exist');
}

/** Best-effort cleanup: a failed Cloudinary delete must not fail the request. */
async function safeDeleteImage(publicId: string): Promise<void> {
  try {
    await deleteImage(publicId);
  } catch (err) {
    console.error(`Failed to delete Cloudinary image ${publicId}`, err);
  }
}

export async function list(query: ListProductsQuery, role: Role): Promise<ProductDoc[]> {
  const filter: QueryFilter<ProductAttrs> = {};
  // Cashiers only ever see active products.
  if (role !== 'admin' || !query.includeInactive) filter.isActive = true;
  if (query.category) filter.category = query.category;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { sku: rx }];
  }
  return Product.find(filter).sort({ name: 1 }).populate(CATEGORY_POPULATE);
}

export async function getById(id: string, role: Role): Promise<ProductDoc> {
  const product = await Product.findById(id).populate(CATEGORY_POPULATE);
  if (!product || (role !== 'admin' && !product.isActive)) {
    throw new ApiError(404, 'Product not found');
  }
  return product;
}

export async function create(input: CreateProductInput, file?: ImageFile): Promise<ProductDoc> {
  await assertCategoryExists(input.category);
  const image: UploadedImage | undefined = file ? await uploadImage(file.buffer) : undefined;
  let product: ProductDoc;
  try {
    product = await Product.create({ ...input, image });
  } catch (err) {
    // e.g. duplicate SKU: don't leave an orphaned upload behind.
    if (image) await safeDeleteImage(image.publicId);
    throw err;
  }
  return product.populate(CATEGORY_POPULATE);
}

export async function update(
  id: string,
  input: UpdateProductInput,
  file?: ImageFile,
): Promise<ProductDoc> {
  if (Object.keys(input).length === 0 && !file) {
    throw new ApiError(400, 'Provide at least one field or an image');
  }
  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, 'Product not found');
  if (input.category) await assertCategoryExists(input.category);

  const oldPublicId = product.image?.publicId;
  const newImage = file ? await uploadImage(file.buffer) : undefined;

  product.set(input);
  if (newImage) product.set('image', newImage);
  try {
    await product.save();
  } catch (err) {
    if (newImage) await safeDeleteImage(newImage.publicId);
    throw err;
  }

  if (newImage && oldPublicId) await safeDeleteImage(oldPublicId);
  return product.populate(CATEGORY_POPULATE);
}

/** Soft delete: the product stays for sales history but is hidden from cashiers. */
export async function remove(id: string): Promise<void> {
  const product = await Product.findByIdAndUpdate(id, { isActive: false });
  if (!product) throw new ApiError(404, 'Product not found');
}
