import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates req.body / req.query / req.params with zod.
 * - Parsed body replaces `req.body`.
 * - Parsed query goes on `res.locals.query` (Express 5's `req.query` is a read-only getter).
 * - Parsed params replace `req.params`.
 * A ZodError is thrown and turned into a 400 by errorHandler.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    if (schemas.params) req.params = schemas.params.parse(req.params) as typeof req.params;
    if (schemas.query) res.locals.query = schemas.query.parse(req.query);
    if (schemas.body) req.body = schemas.body.parse(req.body);
    next();
  };
}
