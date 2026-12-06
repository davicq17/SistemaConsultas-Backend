import { Hono } from 'hono';
import type { RegistroBloqueRequest, UpdateBloqueRequest } from '../dto/index.js';
import { registroBloqueSchema, updateBloqueSchema } from '../dto/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { bloqueService } from '../services/bloque.service.js';
import type { AppEnv } from '../types/context.js';
import { parseId } from '../utils/http-error.js';

export const bloqueController = new Hono<AppEnv>();

bloqueController.use('*', authMiddleware);

bloqueController.get('/', async (c) => {
  return c.json(await bloqueService.listarBloques());
});

bloqueController.get('/:id', async (c) => {
  return c.json(await bloqueService.obtenerBloquePorId(parseId(c.req.param('id'))));
});

bloqueController.post(
  '/',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', registroBloqueSchema),
  async (c) => {
    const body = c.req.valid('json') as RegistroBloqueRequest;
    return c.json(await bloqueService.registrarBloque(body), 201);
  },
);

bloqueController.put(
  '/:id',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', updateBloqueSchema),
  async (c) => {
    const body = c.req.valid('json') as UpdateBloqueRequest;
    return c.json(await bloqueService.actualizarBloque(parseId(c.req.param('id')), body));
  },
);

bloqueController.delete(
  '/:id',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  async (c) => {
    await bloqueService.eliminarBloque(parseId(c.req.param('id')));
    return c.body(null, 204);
  },
);
