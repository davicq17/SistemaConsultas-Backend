import { createMiddleware } from 'hono/factory';
import { Rol } from '../types/enums.js';
import type { AppEnv } from '../types/context.js';
import { ForbiddenError, UnauthorizedError } from '../utils/http-error.js';

/**
 * Middleware que exige que el usuario autenticado tenga uno de los roles indicados.
 * Debe registrarse despues de `authMiddleware` en la cadena de middlewares/handlers.
 */
export const requireRoles = (...roles: Rol[]) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const usuario = c.get('user');

    if (!usuario) {
      throw new UnauthorizedError('No autenticado.');
    }

    if (!usuario.rol) {
      throw new ForbiddenError('Acceso denegado.');
    }

    if (!roles.includes(usuario.rol)) {
      throw new ForbiddenError('Acceso denegado.');
    }

    await next();
  });
