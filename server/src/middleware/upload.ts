import type { RequestHandler } from 'express';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED = /^image\/(jpeg|png|webp)$/;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.test(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, 'Image must be a JPEG, PNG or WebP file'));
  },
});

const single = upload.single('image');

/** Parses multipart form data with an optional `image` file. Multer errors become ApiError 400. */
export const uploadSingleImage: RequestHandler = (req, res, next) => {
  single(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof ApiError) return next(err);
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 2 MB or smaller' : `Upload error: ${err.message}`;
      return next(new ApiError(400, message));
    }
    next(err);
  });
};
