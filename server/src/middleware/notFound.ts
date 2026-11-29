import type { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError.js';

export const notFound: RequestHandler = (req) => {
  throw new ApiError(404, `Not found: ${req.method} ${req.originalUrl}`);
};
