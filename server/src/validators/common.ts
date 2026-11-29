import { isValidObjectId } from 'mongoose';
import { z } from 'zod';

export const objectId = z.string().refine((v) => isValidObjectId(v) && /^[a-f\d]{24}$/i.test(v), {
  message: 'Invalid id',
});

export const idParamSchema = z.object({ id: objectId });
export type IdParam = z.infer<typeof idParamSchema>;
