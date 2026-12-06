import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppEnv } from '../types/context.js';
import { HttpError } from '../utils/http-error.js';
import { nowIsoLocal } from '../utils/date.js';

const STATUS_TEXT: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  500: 'Internal Server Error',
};

export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof HttpError) {
    return c.json(
      {
        timestamp: nowIsoLocal(),
        status: err.status,
        error: STATUS_TEXT[err.status] ?? 'Error',
        message: err.message,
        errors: err.errors ?? null,
      },
      err.status as ContentfulStatusCode,
    );
  }

  if (err instanceof HTTPException) {
    const status = err.status;
    const message =
      status === 400
        ? 'El cuerpo de la solicitud no es un JSON válido.'
        : (err.message || STATUS_TEXT[status] || 'Error');

    return c.json(
      {
        timestamp: nowIsoLocal(),
        status,
        error: STATUS_TEXT[status] ?? 'Error',
        message,
        errors: null,
      },
      status,
    );
  }

  if (err instanceof SyntaxError) {
    return c.json(
      {
        timestamp: nowIsoLocal(),
        status: 400,
        error: STATUS_TEXT[400],
        message: 'El cuerpo de la solicitud no es un JSON válido.',
        errors: null,
      },
      400,
    );
  }

  console.error('[ERROR NO CONTROLADO]', err);

  return c.json(
    {
      timestamp: nowIsoLocal(),
      status: 500,
      error: STATUS_TEXT[500],
      message: 'Error interno del servidor.',
      errors: null,
    },
    500,
  );
};
