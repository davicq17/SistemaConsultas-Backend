import { Hono } from 'hono';
import type {
  AsignarRecursoFisicoRequest,
  CambiarEstadoSolicitudRequest,
  ReasignarDocenteRequest,
  RegistroSolicitudRequest,
  UpdateSolicitudRequest,
} from '../dto/index.js';
import {
  asignarRecursoFisicoSchema,
  cambiarEstadoSolicitudSchema,
  reasignarDocenteSchema,
  registroSolicitudSchema,
  updateSolicitudSchema,
} from '../dto/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRoles } from '../middleware/roles.js';
import { validate } from '../middleware/validate.js';
import { eventoService } from '../services/evento.service.js';
import { solicitudService } from '../services/solicitud.service.js';
import type { AppEnv } from '../types/context.js';
import { parseId } from '../utils/http-error.js';

export const solicitudController = new Hono<AppEnv>();

solicitudController.get('/mis-solicitudes', authMiddleware, async (c) => {
  return c.json(await solicitudService.listarMisSolicitudes(c.get('user')));
});

solicitudController.get(
  '/:id/eventos',
  authMiddleware,
  async (c) => {
    return c.json(await eventoService.listarEventos(parseId(c.req.param('id')), c.get('user')));
  },
);

solicitudController.get(
  '/',
  authMiddleware,
  requireRoles('ADMINISTRADOR', 'DOCENTE'),
  async (c) => {
    const usuario = c.get('user');
    return c.json(await solicitudService.listarParaUsuario(usuario));
  },
);

solicitudController.get(
  '/:id',
  authMiddleware,
  async (c) => {
    return c.json(await solicitudService.obtenerPorId(parseId(c.req.param('id')), c.get('user')));
  },
);

solicitudController.post(
  '/',
  authMiddleware,
  requireRoles('ESTUDIANTE'),
  validate('json', registroSolicitudSchema),
  async (c) => {
    const body = c.req.valid('json') as RegistroSolicitudRequest;
    return c.json(await solicitudService.registrar(body, c.get('user')), 201);
  },
);

solicitudController.put(
  '/:id',
  authMiddleware,
  validate('json', updateSolicitudSchema),
  async (c) => {
    const body = c.req.valid('json') as UpdateSolicitudRequest;
    return c.json(await solicitudService.actualizar(parseId(c.req.param('id')), body, c.get('user')));
  },
);

solicitudController.patch(
  '/:id/recurso-fisico',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', asignarRecursoFisicoSchema),
  async (c) => {
    const body = c.req.valid('json') as AsignarRecursoFisicoRequest;
    return c.json(
      await solicitudService.asignarRecursoFisico(parseId(c.req.param('id')), body, c.get('user')),
    );
  },
);

solicitudController.patch(
  '/:id/estado',
  authMiddleware,
  validate('json', cambiarEstadoSolicitudSchema),
  async (c) => {
    const body = c.req.valid('json') as CambiarEstadoSolicitudRequest;
    return c.json(
      await solicitudService.cambiarEstado(parseId(c.req.param('id')), body, c.get('user')),
    );
  },
);

solicitudController.patch(
  '/:id/docente',
  authMiddleware,
  requireRoles('ADMINISTRADOR'),
  validate('json', reasignarDocenteSchema),
  async (c) => {
    const body = c.req.valid('json') as ReasignarDocenteRequest;
    return c.json(
      await solicitudService.reasignarDocente(parseId(c.req.param('id')), body, c.get('user')),
    );
  },
);
