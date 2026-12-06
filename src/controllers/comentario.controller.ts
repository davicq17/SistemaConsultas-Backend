import { Hono } from 'hono';
import type { RegistroComentarioRequest, UpdateComentarioRequest } from '../dto/index.js';
import { registroComentarioSchema, updateComentarioSchema } from '../dto/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { comentarioService } from '../services/comentario.service.js';
import type { AppEnv } from '../types/context.js';
import { parseId } from '../utils/http-error.js';

export const comentarioController = new Hono<AppEnv>();

comentarioController.use('*', authMiddleware);

comentarioController.post(
  '/',
  validate('json', registroComentarioSchema),
  async (c) => {
    const body = c.req.valid('json') as RegistroComentarioRequest;
    return c.json(await comentarioService.registrarComentario(body, c.get('user')), 201);
  },
);

comentarioController.get('/solicitud/:solicitudId', async (c) => {
  return c.json(
    await comentarioService.listarComentariosPorSolicitud(
      parseId(c.req.param('solicitudId')),
      c.get('user'),
    ),
  );
});

comentarioController.get('/:id', async (c) => {
  return c.json(
    await comentarioService.obtenerComentarioPorId(parseId(c.req.param('id')), c.get('user')),
  );
});

comentarioController.put('/:id', validate('json', updateComentarioSchema), async (c) => {
  const body = c.req.valid('json') as UpdateComentarioRequest;
  return c.json(
    await comentarioService.actualizarComentario(
      parseId(c.req.param('id')),
      body,
      c.get('user'),
    ),
  );
});
