import { createMiddleware } from 'hono/factory';
import { verificarToken } from '../config/jwt.js';
import { usuarioRepository } from '../repositories/usuario.repository.js';
import type { AppEnv } from '../types/context.js';
import { UnauthorizedError } from '../utils/http-error.js';

export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization');

  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('No autenticado.');
  }

  const correo = await verificarToken(header.slice(7));
  if (!correo) {
    throw new UnauthorizedError('Token inválido o expirado.');
  }

  const usuario = await usuarioRepository.findByCorreoActivo(correo);
  if (!usuario) {
    throw new UnauthorizedError('Usuario no encontrado.');
  }

  c.set('user', usuario);
  c.set('correo', usuario.correo);

  await next();
});

export const optionalAuthMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization');

  if (header && header.startsWith('Bearer ')) {
    const correo = await verificarToken(header.slice(7));
    if (correo) {
      const usuario = await usuarioRepository.findByCorreoActivo(correo);
      if (usuario) {
        c.set('user', usuario);
        c.set('correo', usuario.correo);
      }
    }
  }

  await next();
});
