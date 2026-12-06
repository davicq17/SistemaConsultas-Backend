import {
  bigint,
  bigserial,
  boolean,
  date,
  index,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  ESTADOS_SOLICITUD,
  PRIORIDADES_SOLICITUD,
  ROLES,
  TIPOS_EVENTO,
  TIPOS_NOTIFICACION,
  TIPOS_RECURSO_FISICO,
} from '../types/enums.js';

export const rolEnum = pgEnum('rol', [...ROLES]);
export const estadoSolicitudEnum = pgEnum('estado_solicitud', [...ESTADOS_SOLICITUD]);
export const prioridadSolicitudEnum = pgEnum('prioridad_solicitud', [...PRIORIDADES_SOLICITUD]);
export const tipoRecursoFisicoEnum = pgEnum('tipo_recurso_fisico', [...TIPOS_RECURSO_FISICO]);
export const tipoNotificacionEnum = pgEnum('tipo_notificacion', [...TIPOS_NOTIFICACION]);
export const tipoEventoEnum = pgEnum('tipo_evento', [...TIPOS_EVENTO]);

export const programasAcademicos = pgTable('programas_academicos', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  nombre: varchar('nombre', { length: 150 }).notNull(),
  activo: boolean('activo').notNull().default(true),
});

export const usuarios = pgTable(
  'usuarios',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    identificacion: varchar('identificacion', { length: 20 }).notNull().unique(),
    nombre: varchar('nombre', { length: 100 }).notNull(),
    apellido: varchar('apellido', { length: 100 }).notNull(),
    correo: varchar('correo', { length: 150 }).notNull().unique(),
    password: varchar('password', { length: 255 }).notNull(),
    rol: rolEnum('rol').notNull().default('ESTUDIANTE'),
    programaId: bigint('programa_id', { mode: 'number' }).references(
      () => programasAcademicos.id,
    ),
    activo: boolean('activo').notNull().default(true),
    fechaCreacion: timestamp('fecha_creacion', { withTimezone: false, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('usuarios_programa_id_idx').on(table.programaId)],
);

export const modulos = pgTable('modulos', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  nombre: varchar('nombre', { length: 150 }).notNull(),
  descripcion: varchar('descripcion', { length: 500 }).notNull().default(''),
  activo: boolean('activo').notNull().default(true),
});

export const sedes = pgTable('sedes', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  nombre: varchar('nombre', { length: 100 }).notNull(),
  activo: boolean('activo').notNull().default(true),
});

export const bloques = pgTable(
  'bloques',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    nombre: varchar('nombre', { length: 255 }).notNull(),
    activo: boolean('activo').notNull().default(true),
    sedeId: bigint('sede_id', { mode: 'number' })
      .notNull()
      .references(() => sedes.id),
  },
  (table) => [index('bloques_sede_id_idx').on(table.sedeId)],
);

export const recursosFisicos = pgTable(
  'recursos_fisicos',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    nombre: varchar('nombre', { length: 255 }).notNull(),
    tipo: tipoRecursoFisicoEnum('tipo').notNull().default('SALON'),
    activo: boolean('activo').notNull().default(true),
    bloqueId: bigint('bloque_id', { mode: 'number' })
      .notNull()
      .references(() => bloques.id),
  },
  (table) => [index('recursos_fisicos_bloque_id_idx').on(table.bloqueId)],
);

export const solicitudesConsultas = pgTable(
  'solicitudes_consultas',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    numeroConsulta: varchar('numero_consulta', { length: 30 }).notNull().unique(),
    estado: estadoSolicitudEnum('estado').notNull().default('PENDIENTE'),
    prioridad: prioridadSolicitudEnum('prioridad').notNull().default('MEDIA'),
    asunto: varchar('asunto', { length: 200 }).notNull(),
    descripcion: text('descripcion').notNull(),
    fechaCreacion: timestamp('fecha_creacion', { withTimezone: false, mode: 'string' })
      .notNull()
      .defaultNow(),
    fechaConsulta: date('fecha_consulta', { mode: 'string' }).notNull(),
    horaConsulta: time('hora_consulta').notNull(),
    estudianteId: bigint('estudiante_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    docenteId: bigint('docente_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    moduloId: bigint('modulo_id', { mode: 'number' })
      .notNull()
      .references(() => modulos.id),
    recursoFisicoId: bigint('recurso_fisico_id', { mode: 'number' }).references(
      () => recursosFisicos.id,
    ),
  },
  (table) => [
    index('solicitudes_consultas_estudiante_id_idx').on(table.estudianteId),
    index('solicitudes_consultas_docente_id_idx').on(table.docenteId),
    index('solicitudes_consultas_modulo_id_idx').on(table.moduloId),
    index('solicitudes_consultas_recurso_fisico_id_idx').on(table.recursoFisicoId),
  ],
);

export const comentarios = pgTable(
  'comentarios',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    contenido: text('contenido').notNull(),
    fechaCreacion: timestamp('fecha_creacion', { withTimezone: false, mode: 'string' })
      .notNull()
      .defaultNow(),
    editado: boolean('editado').notNull().default(false),
    autorId: bigint('autor_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    solicitudId: bigint('solicitud_id', { mode: 'number' })
      .notNull()
      .references(() => solicitudesConsultas.id),
  },
  (table) => [
    index('comentarios_autor_id_idx').on(table.autorId),
    index('comentarios_solicitud_id_idx').on(table.solicitudId),
  ],
);

export const eventosSolicitud = pgTable(
  'eventos_solicitud',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    solicitudId: bigint('solicitud_id', { mode: 'number' })
      .notNull()
      .references(() => solicitudesConsultas.id),
    usuarioId: bigint('usuario_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    tipoEvento: tipoEventoEnum('tipo_evento').notNull(),
    descripcion: text('descripcion').notNull().default(''),
    fechaEvento: timestamp('fecha_evento', { withTimezone: false, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('eventos_solicitud_solicitud_id_idx').on(table.solicitudId),
    index('eventos_solicitud_usuario_id_idx').on(table.usuarioId),
  ],
);

export const notificaciones = pgTable(
  'notificaciones',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    remitenteId: bigint('remitente_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    destinatarioId: bigint('destinatario_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    solicitudConsultaId: bigint('solicitud_consulta_id', { mode: 'number' })
      .notNull()
      .references(() => solicitudesConsultas.id),
    tipo: tipoNotificacionEnum('tipo').notNull(),
    titulo: varchar('titulo', { length: 255 }).notNull(),
    mensaje: text('mensaje').notNull(),
    leida: boolean('leida').notNull(),
    fechaCreacion: timestamp('fecha_creacion', { withTimezone: false, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('notificaciones_remitente_id_idx').on(table.remitenteId),
    index('notificaciones_destinatario_id_idx').on(table.destinatarioId),
    index('notificaciones_solicitud_consulta_id_idx').on(table.solicitudConsultaId),
  ],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    token: varchar('token', { length: 255 }).notNull().unique(),
    usuarioId: bigint('usuario_id', { mode: 'number' })
      .notNull()
      .references(() => usuarios.id),
    fechaExpiracion: timestamp('fecha_expiracion', {
      withTimezone: false,
      mode: 'string',
    }).notNull(),
    utilizado: boolean('utilizado').notNull().default(false),
  },
  (table) => [index('password_reset_tokens_usuario_id_idx').on(table.usuarioId)],
);

export type ProgramaRow = typeof programasAcademicos.$inferSelect;
export type UsuarioRow = typeof usuarios.$inferSelect;
export type ModuloRow = typeof modulos.$inferSelect;
export type SedeRow = typeof sedes.$inferSelect;
export type BloqueRow = typeof bloques.$inferSelect;
export type RecursoFisicoRow = typeof recursosFisicos.$inferSelect;
export type SolicitudRow = typeof solicitudesConsultas.$inferSelect;
export type ComentarioRow = typeof comentarios.$inferSelect;
export type EventoSolicitudRow = typeof eventosSolicitud.$inferSelect;
export type NotificacionRow = typeof notificaciones.$inferSelect;
export type PasswordResetTokenRow = typeof passwordResetTokens.$inferSelect;
