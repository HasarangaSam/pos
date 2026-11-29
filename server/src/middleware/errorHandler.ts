import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { z, ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

interface ErrorBody {
  message: string;
  details?: unknown;
  stack?: string;
}

function isDuplicateKeyError(err: unknown): err is { code: number; keyValue?: Record<string, unknown> } {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 11000;
}

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  let status = 500;
  const body: ErrorBody = { message: 'Internal server error' };

  if (err instanceof ApiError) {
    status = err.status;
    body.message = err.message;
    if (err.details !== undefined) body.details = err.details;
  } else if (err instanceof ZodError) {
    status = 400;
    body.message = 'Validation failed';
    body.details = z.flattenError(err).fieldErrors;
  } else if (isDuplicateKeyError(err)) {
    status = 409;
    const fields = Object.keys(err.keyValue ?? {});
    body.message = fields.length ? `Duplicate value for ${fields.join(', ')}` : 'Duplicate value';
    if (fields.length) body.details = err.keyValue;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    body.message = 'Validation failed';
    body.details = Object.fromEntries(
      Object.entries(err.errors).map(([path, e]) => [path, [e.message]]),
    );
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    body.message = `Invalid ${err.path}`;
  } else if (
    typeof err === 'object' &&
    err !== null &&
    (err as { type?: unknown }).type === 'entity.parse.failed'
  ) {
    // Malformed JSON body from express.json()
    status = 400;
    body.message = 'Malformed JSON body';
  }

  if (status === 500) {
    if (env.NODE_ENV !== 'test') console.error(err);
    if (env.NODE_ENV !== 'production' && err instanceof Error) body.stack = err.stack;
  }

  res.status(status).json(body);
};
