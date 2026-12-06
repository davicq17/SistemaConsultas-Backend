import type {
  BloqueRow,
  ComentarioRow,
  EventoSolicitudRow,
  ModuloRow,
  NotificacionRow,
  ProgramaRow,
  RecursoFisicoRow,
  SedeRow,
  SolicitudRow,
  UsuarioRow,
} from '../db/schema.js';
import { toIsoDateTime } from '../utils/date.js';

export type SolicitudExpandida = {
  solicitud: SolicitudRow;
  estudiante: UsuarioRow;
  docente: UsuarioRow;
  modulo: ModuloRow;
  recursoFisico: RecursoFisicoRow | null;
  programa: ProgramaRow | null;
};

export type ComentarioExpandido = {
  comentario: ComentarioRow;
  autor: UsuarioRow;
  solicitud: SolicitudRow;
};

export type EventoExpandido = {
  evento: EventoSolicitudRow;
  usuario: UsuarioRow;
};

export type NotificacionExpandida = {
  notificacion: NotificacionRow;
  remitente: UsuarioRow;
  destinatario: UsuarioRow;
  solicitud: SolicitudRow;
};

export function toUsuarioResponse(row: { usuario: UsuarioRow; programa: ProgramaRow | null }) {
  return {
    id: row.usuario.id,
    identificacion: row.usuario.identificacion,
    nombre: row.usuario.nombre,
    apellido: row.usuario.apellido,
    correo: row.usuario.correo,
    rol: row.usuario.rol,
    programaId: row.programa?.id ?? null,
    programaNombre: row.programa?.nombre ?? null,
    activo: row.usuario.activo,
    fechaCreacion: toIsoDateTime(row.usuario.fechaCreacion),
  };
}

export function toProgramaResponse(programa: ProgramaRow) {
  return {
    id: programa.id,
    nombre: programa.nombre,
    activo: programa.activo,
  };
}

export function toModuloResponse(modulo: ModuloRow) {
  return {
    id: modulo.id,
    nombre: modulo.nombre,
    descripcion: modulo.descripcion,
    activo: modulo.activo,
  };
}

export function toSedeResponse(sede: SedeRow) {
  return {
    id: sede.id,
    nombre: sede.nombre,
    activo: sede.activo,
  };
}

export function toBloqueResponse(row: { bloque: BloqueRow; sede: SedeRow }) {
  return {
    id: row.bloque.id,
    nombre: row.bloque.nombre,
    sedeId: row.sede.id,
    sedeNombre: row.sede.nombre,
    activo: row.bloque.activo,
  };
}

export function toRecursoFisicoResponse(row: { recurso: RecursoFisicoRow; bloque: BloqueRow }) {
  return {
    id: row.recurso.id,
    nombre: row.recurso.nombre,
    bloqueId: row.bloque.id,
    bloqueNombre: row.bloque.nombre,
    tipo: row.recurso.tipo,
    activo: row.recurso.activo,
  };
}

export function toSolicitudResponse(row: SolicitudExpandida) {
  return {
    id: row.solicitud.id,
    numeroConsulta: row.solicitud.numeroConsulta,
    estado: row.solicitud.estado,
    prioridad: row.solicitud.prioridad,
    asunto: row.solicitud.asunto,
    descripcion: row.solicitud.descripcion,
    fechaCreacion: toIsoDateTime(row.solicitud.fechaCreacion),
    fechaConsulta: row.solicitud.fechaConsulta,
    horaConsulta: row.solicitud.horaConsulta,
    identificacionEstudiante: row.estudiante.identificacion,
    nombreCompletoEstudiante: `${row.estudiante.nombre} ${row.estudiante.apellido}`,
    identificacionDocente: row.docente.identificacion,
    nombreCompletoDocente: `${row.docente.nombre} ${row.docente.apellido}`,
    nombreModulo: row.modulo.nombre,
    nombrePrograma: row.programa?.nombre ?? 'Sin programa',
    nombreRecursoFisico: row.recursoFisico?.nombre ?? 'Sin asignar',
  };
}

export function toComentarioResponse(row: ComentarioExpandido) {
  return {
    id: row.comentario.id,
    contenido: row.comentario.contenido,
    autorId: row.autor.id,
    nombreAutor: `${row.autor.nombre} ${row.autor.apellido}`,
    consultaId: row.solicitud.id,
    numeroConsulta: row.solicitud.numeroConsulta,
    fechaCreacion: toIsoDateTime(row.comentario.fechaCreacion),
    editado: row.comentario.editado,
  };
}

export function toEventoResponse(row: EventoExpandido) {
  return {
    id: row.evento.id,
    solicitudId: row.evento.solicitudId,
    usuarioId: row.usuario.id,
    nombreUsuario: `${row.usuario.nombre} ${row.usuario.apellido}`,
    tipoEvento: row.evento.tipoEvento,
    descripcion: row.evento.descripcion,
    fechaEvento: toIsoDateTime(row.evento.fechaEvento),
  };
}

export function toNotificacionResponse(row: NotificacionExpandida) {
  return {
    id: row.notificacion.id,
    remitenteId: row.remitente.id,
    nombreRemitente: `${row.remitente.nombre} ${row.remitente.apellido}`,
    nombreDestinatario: `${row.destinatario.nombre} ${row.destinatario.apellido}`,
    solicitudConsultaId: row.solicitud.id,
    numeroConsulta: row.solicitud.numeroConsulta,
    tipo: row.notificacion.tipo,
    titulo: row.notificacion.titulo,
    mensaje: row.notificacion.mensaje,
    leida: row.notificacion.leida,
    fechaCreacion: toIsoDateTime(row.notificacion.fechaCreacion),
  };
}
