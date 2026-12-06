import { Hono } from 'hono';
import type { RegistroRecursoFisicoRequest, UpdateRecursoFisicoRequest } from '../dto/index.js';
import { registroRecursoFisicoSchema, updateRecursoFisicoSchema } from '../dto/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { recursoFisicoService } from '../services/recurso-fisico.service.js';
import type { AppEnv } from '../types/context.js';
import { parseId } from '../utils/http-error.js';

export const recursoFisicoController = new Hono<AppEnv>();

recursoFisicoController.use('*', authMiddleware);

recursoFisicoController.get('/', async (c) => {
  return c.json(await recursoFisicoService.listarRecursosFisicos());
});

recursoFisicoController.get('/:id', async (c) => {
  return c.json(
    await recursoFisicoService.obtenerRecursoFisicoPorId(parseId(c.req.param('id'))),
  );
});

recursoFisicoController.post(
  '/',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', registroRecursoFisicoSchema),
  async (c) => {
    const body = c.req.valid('json') as RegistroRecursoFisicoRequest;
    return c.json(await recursoFisicoService.registrarRecursoFisico(body), 201);
  },
);

recursoFisicoController.put(
  '/:id',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', updateRecursoFisicoSchema),
  async (c) => {
    const body = c.req.valid('json') as UpdateRecursoFisicoRequest;
    return c.json(await recursoFisicoService.actualizarRecursoFisico(parseId(c.req.param('id')), body));
  },
);

recursoFisicoController.delete(
  '/:id',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  async (c) => {
    await recursoFisicoService.eliminarRecursoFisico(parseId(c.req.param('id')));
    return c.body(null, 204);
  },
);
