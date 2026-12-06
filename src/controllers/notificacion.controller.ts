import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.js';
import { notificacionService } from '../services/notificacion.service.js';
import type { AppEnv } from '../types/context.js';
import { parseId } from '../utils/http-error.js';

export const notificacionController = new Hono<AppEnv>();

notificacionController.use('*', authMiddleware);

notificacionController.get('/', async (c) => {
  return c.json(await notificacionService.listarNotificaciones(c.get('user')));
});

notificacionController.get('/no-leidas/count', async (c) => {
  return c.json(await notificacionService.contarNotificacionesNoLeidas(c.get('user')));
});

notificacionController.patch('/:id/leer', async (c) => {
  return c.json(
    await notificacionService.marcarComoLeida(parseId(c.req.param('id')), c.get('user')),
  );
});
