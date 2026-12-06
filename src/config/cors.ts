import { cors } from 'hono/cors';
import { env } from './env.js';

export const corsMiddleware = cors({
  origin: (origin) => {
    if (env.CORS_ORIGIN === '*' || !env.CORS_ORIGIN) {
      return origin;
    }
    return env.CORS_ORIGIN;
  },
  allowMethods: (_origin, c) => [
    c.req.header('Access-Control-Request-Method') ?? c.req.method,
  ],
  credentials: true,
});
