import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

type RequestShape = { body: unknown; query: unknown; params: unknown };

export function validate(schema: ZodType<RequestShape>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    schema.parse({
      // Express leaves `req.body` as undefined when no body is sent (typical for GET).
      // Our Zod request schemas often declare `body: z.object({}).passthrough()` which expects an object,
      // so normalize missing shapes to empty objects before validation.
      body: req.body ?? {},
      query: req.query ?? {},
      params: req.params ?? {},
    });
    next();
  };
}


