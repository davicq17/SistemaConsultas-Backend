import type { UsuarioRow } from '../db/schema.js';
import { toEventoResponse, type SolicitudExpandida } from '../mappers/index.js';
import { eventoRepository } from '../repositories/evento.repository.js';
import { solicitudRepository } from '../repositories/solicitud.repository.js';
import type { EstadoSolicitud, TipoEvento } from '../types/enums.js';
import { nowTimestamp, toLocalTimeString } from '../utils/date.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';

async function registrarEvento(
  solicitudId: number,
  usuario: UsuarioRow,
  tipoEvento: TipoEvento,
  descripcion: string,
): Promise<void> {
  await eventoRepository.create({
    solicitudId,
    usuarioId: usuario.id,
    tipoEvento,
    descripcion,
    fechaEvento: nowTimestamp(),
  });
}

async function obtenerSolicitud(solicitudId: number): Promise<SolicitudExpandida> {
  const solicitud = await solicitudRepository.findById(solicitudId);
  if (!solicitud) {
    throw new NotFoundError('Solicitud no encontrada.');
  }
  return solicitud;
}

function validarParticipante(solicitud: SolicitudExpandida, usuario: UsuarioRow): void {
  if (usuario.id !== solicitud.solicitud.estudianteId && usuario.id !== solicitud.solicitud.docenteId) {
    throw new BadRequestError('El usuario no pertenece a esta solicitud.');
  }
}

function obtenerTipoEvento(estado: EstadoSolicitud): TipoEvento {
  switch (estado) {
    case 'RECHAZADA':
      return 'RECHAZO';
    case 'CANCELADA':
      return 'CANCELACION';
    case 'RESUELTA':
    case 'EN_PROCESO':
      return 'CAMBIO_ESTADO';
    default:
      throw new BadRequestError(`No existe evento definido para el estado ${estado}`);
  }
}

function obtenerContenidoDescripcion(solicitud: SolicitudExpandida, usuario: UsuarioRow): string {
  const nombre = `${usuario.nombre} ${usuario.apellido}`;

  switch (solicitud.solicitud.estado) {
    case 'EN_PROCESO':
      return `EL docente ${nombre} cambió el estado de la solicitud a EN_PROCESO..`;
    case 'RESUELTA':
      return `El docente ${nombre} cambió el estado de la consulta a RESUELTA. `;
    case 'CANCELADA':
      return `${nombre} ha cancelado la solicitud de consulta.`;
    case 'RECHAZADA':
      return `${nombre} ha rechazado la solicitud de consulta.`;
    default:
      throw new BadRequestError(
        `No existe evento definido para el estado ${solicitud.solicitud.estado}`,
      );
  }
}

export const eventoService = {
  async nuevaSolicitud(solicitud: SolicitudExpandida, usuario: UsuarioRow): Promise<void> {
    await registrarEvento(
      solicitud.solicitud.id,
      usuario,
      'CREACION',
      `${usuario.nombre} ${usuario.apellido} ha creado la solicitud de consulta ${solicitud.solicitud.numeroConsulta}.`,
    );
  },

  async cambioEstado(solicitud: SolicitudExpandida, usuario: UsuarioRow): Promise<void> {
    const tipoEvento = obtenerTipoEvento(solicitud.solicitud.estado);
    const descripcion = obtenerContenidoDescripcion(solicitud, usuario);
    await registrarEvento(solicitud.solicitud.id, usuario, tipoEvento, descripcion);
  },

  async cambioAgenda(solicitud: SolicitudExpandida, usuario: UsuarioRow): Promise<void> {
    await registrarEvento(
      solicitud.solicitud.id,
      usuario,
      'CAMBIO_AGENDAMIENTO',
      `${usuario.nombre} ${usuario.apellido} reprogramó la consulta para el ${solicitud.solicitud.fechaConsulta} a las ${toLocalTimeString(solicitud.solicitud.horaConsulta)}.`,
    );
  },

  async asignacionRecurso(solicitud: SolicitudExpandida, usuario: UsuarioRow): Promise<void> {
    const recurso = solicitud.recursoFisico;
    if (!recurso) {
      throw new BadRequestError('La solicitud no tiene un recurso físico asignado.');
    }
    await registrarEvento(
      solicitud.solicitud.id,
      usuario,
      'ASIGNACION_RECURSO',
      `${usuario.nombre} ${usuario.apellido} asignó el recurso ${recurso.nombre} a la consulta.`,
    );
  },

  async reasignacion(solicitud: SolicitudExpandida, usuario: UsuarioRow): Promise<void> {
    await registrarEvento(
      solicitud.solicitud.id,
      usuario,
      'REASIGNACION_DOCENTE',
      `${usuario.nombre} ${usuario.apellido} le reasignó la consulta al docente: \n${solicitud.docente.nombre} ${solicitud.docente.apellido}.`,
    );
  },

  async nuevoComentario(solicitud: SolicitudExpandida, usuario: UsuarioRow): Promise<void> {
    await registrarEvento(
      solicitud.solicitud.id,
      usuario,
      'COMENTARIO',
      `${usuario.nombre} ${usuario.apellido} agregó un comentario a la consulta.`,
    );
  },

  async listarEventos(id: number, usuario: UsuarioRow) {
    const solicitud = await obtenerSolicitud(id);
    validarParticipante(solicitud, usuario);
    const eventos = await eventoRepository.findAllBySolicitudOrderByFechaEventoDesc(id);
    return eventos.map(toEventoResponse);
  },
};
