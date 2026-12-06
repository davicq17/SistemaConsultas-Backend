import { Hono } from 'hono';
import { corsMiddleware } from './config/cors.js';
import { authController } from './controllers/auth.controller.js';
import { bloqueController } from './controllers/bloque.controller.js';
import { comentarioController } from './controllers/comentario.controller.js';
import { moduloController } from './controllers/modulo.controller.js';
import { notificacionController } from './controllers/notificacion.controller.js';
import { programaController } from './controllers/programa.controller.js';
import { recursoFisicoController } from './controllers/recurso-fisico.controller.js';
import { sedeController } from './controllers/sede.controller.js';
import { solicitudController } from './controllers/solicitud.controller.js';
import { usuarioController } from './controllers/usuario.controller.js';
import { errorHandler } from './middleware/error-handler.js';
import type { AppEnv } from './types/context.js';
import { nowIsoLocal } from './utils/date.js';

const app = new Hono<AppEnv>();

app.use('*', corsMiddleware);
app.onError(errorHandler);

app.notFound((c) =>
  c.json(
    {
      timestamp: nowIsoLocal(),
      status: 404,
      error: 'Not Found',
      message: 'Recurso no encontrado.',
      errors: null,
    },
    404,
  ),
);

app.get('/', (c) => c.text('Sistema de Gestión de Consultas Académicas API'));

app.route('/auth', authController);
app.route('/usuarios', usuarioController);
app.route('/programas', programaController);
app.route('/modulos', moduloController);
app.route('/sedes', sedeController);
app.route('/bloques', bloqueController);
app.route('/recursos-fisicos', recursoFisicoController);
app.route('/solicitudes-consultas', solicitudController);
app.route('/comentarios', comentarioController);
app.route('/notificaciones', notificacionController);

export { app };
export default app;
