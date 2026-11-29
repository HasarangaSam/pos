import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

const imageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false },
);

const intMin0 = {
  validator: (v: number) => Number.isInteger(v) && v >= 0,
  message: '{PATH} must be a non-negative integer',
};

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    /** Integer cents (LKR). */
    price: { type: Number, required: true, validate: intMin0 },
    stock: { type: Number, required: true, default: 0, validate: intMin0 },
    image: { type: imageSchema, required: false },
    isActive: { type: Boolean, required: true, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export type ProductAttrs = InferSchemaType<typeof productSchema>;
export type ProductDoc = HydratedDocument<ProductAttrs>;

export const Product = model('Product', productSchema);
