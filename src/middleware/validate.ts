import { zValidator } from '@hono/zod-validator';
import type { ZodType } from 'zod';
import { BadRequestError } from '../utils/http-error.js';

type Target = 'json' | 'query' | 'param' | 'header' | 'cookie';

export function validate(target: Target, schema: ZodType) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      const errors: Record<string, string> = {};

      for (const issue of result.error.issues) {
        const key = issue.path.length > 0 ? issue.path.join('.') : 'request';
        if (!(key in errors)) {
          errors[key] = issue.message;
        }
      }

      throw new BadRequestError('Error de validació.', errors);
    }
  });
}
