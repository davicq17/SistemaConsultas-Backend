import { Hono } from 'hono';
import type { RegistroProgramaRequest, UpdateProgramaRequest } from '../dto/index.js';
import { registroProgramaSchema, updateProgramaSchema } from '../dto/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { programaService } from '../services/programa.service.js';
import type { AppEnv } from '../types/context.js';
import { parseId } from '../utils/http-error.js';

export const programaController = new Hono<AppEnv>();

programaController.get('/', async (c) => {
  return c.json(await programaService.listarProgramas());
});

programaController.use('*', authMiddleware);

programaController.get('/:id', async (c) => {
  return c.json(await programaService.obtenerProgramaPorId(parseId(c.req.param('id'))));
});

programaController.post(
  '/',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', registroProgramaSchema),
  async (c) => {
    const body = c.req.valid('json') as RegistroProgramaRequest;
    return c.json(await programaService.registrarPrograma(body), 201);
  },
);

programaController.put(
  '/:id',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', updateProgramaSchema),
  async (c) => {
    const body = c.req.valid('json') as UpdateProgramaRequest;
    return c.json(await programaService.actualizarPrograma(parseId(c.req.param('id')), body));
  },
);

programaController.delete(
  '/:id',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  async (c) => {
    await programaService.eliminarPrograma(parseId(c.req.param('id')));
    return c.body(null, 204);
  },
);
