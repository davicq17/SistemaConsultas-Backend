import type { UsuarioRow } from '../db/schema.js';
import {
  toNotificacionResponse,
  type ComentarioExpandido,
  type SolicitudExpandida,
} from '../mappers/index.js';
import { notificacionRepository } from '../repositories/notificacion.repository.js';
import { usuarioRepository } from '../repositories/usuario.repository.js';
import type { EstadoSolicitud, TipoNotificacion } from '../types/enums.js';
import { nowTimestamp, toLocalTimeString } from '../utils/date.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';
import { emailService } from './email.service.js';

async function registrarNotificacion(params: {
  remitenteId: number;
  destinatarioId: number;
  solicitudId: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
}): Promise<void> {
  const destinatario = await usuarioRepository.findByIdActivo(params.destinatarioId);
  if (!destinatario) {
    throw new NotFoundError('Usuario no encontrado.');
  }

  await notificacionRepository.create({
    remitenteId: params.remitenteId,
    destinatarioId: params.destinatarioId,
    solicitudConsultaId: params.solicitudId,
    tipo: params.tipo,
    titulo: params.titulo,
    mensaje: params.mensaje,
    leida: false,
    fechaCreacion: nowTimestamp(),
  });

  if (params.tipo !== 'COMENTARIO') {
    await emailService.enviarCorreo(destinatario.correo, params.titulo, params.mensaje);
  }
}

async function armarNotificacion(
  remitente: UsuarioRow,
  destinatarioId: number,
  tipo: TipoNotificacion,
  solicitudId: number,
  titulo: string,
  mensaje: string,
): Promise<void> {
  await registrarNotificacion({
    remitenteId: remitente.id,
    destinatarioId,
    solicitudId,
    tipo,
    titulo,
    mensaje,
  });
}

function obtenerTipoNotificacion(estado: EstadoSolicitud): TipoNotificacion {
  return estado === 'CANCELADA' ? 'CANCELACION' : 'CAMBIO_ESTADO';
}

function obtenerContenidoNotificacion(
  solicitud: SolicitudExpandida,
  motivo: string | null,
): { titulo: string; mensaje: string } {
  const numero = solicitud.solicitud.numeroConsulta;
  const fecha = solicitud.solicitud.fechaConsulta;
  const hora = toLocalTimeString(solicitud.solicitud.horaConsulta);

  switch (solicitud.solicitud.estado) {
    case 'EN_PROCESO':
      return {
        titulo: 'Solicitud aceptada',
        mensaje: `Tu solicitud de consulta ${numero} ha sido aceptada y se encuentra actualmente en proceso de atención.\nLa consulta está programada para el ${fecha} a las ${hora}.`,
      };
    case 'RECHAZADA':
      return {
        titulo: 'Solicitud rechazada',
        mensaje: `Tu solicitud de consulta ${numero} ha sido rechazada.\nMotivo: ${motivo}`,
      };
    case 'CANCELADA':
      return {
        titulo: 'Consulta cancelada',
        mensaje: `La consulta ${numero} ha sido cancelada. \nMotivo: ${motivo}`,
      };
    case 'RESUELTA':
      return {
        titulo: 'Consulta resuelta',
        mensaje: `La consulta ${numero} ha sido marcada como resuelta.`,
      };
    default:
      throw new BadRequestError(
        `No existe una notificación definida para el estado ${solicitud.solicitud.estado}.`,
      );
  }
}

export const notificacionService = {
  async notificarNuevaSolicitud(
    solicitud: SolicitudExpandida,
    remitente: UsuarioRow,
  ): Promise<void> {
    await armarNotificacion(
      remitente,
      solicitud.docente.id,
      'NUEVA_SOLICITUD',
      solicitud.solicitud.id,
      'Nueva solicitud de consulta',
      `El estudiante ${solicitud.estudiante.nombre} ${solicitud.estudiante.apellido} ha creado una nueva solicitud de consulta con el número ${solicitud.solicitud.numeroConsulta}.\nRevisa los detalles de la solicitud para gestionar su atención.`,
    );
  },

  async notificarCambioAgenda(
    solicitud: SolicitudExpandida,
    destinatario: UsuarioRow,
    motivo: string,
    remitente: UsuarioRow,
  ): Promise<void> {
    await armarNotificacion(
      remitente,
      destinatario.id,
      'CAMBIO_AGENDAMIENTO',
      solicitud.solicitud.id,
      'Cambio en la agenda de tu consulta',
      `La consulta ${solicitud.solicitud.numeroConsulta} ha sido reprogramada para el ${solicitud.solicitud.fechaConsulta} a las ${toLocalTimeString(solicitud.solicitud.horaConsulta)}. \nMotivo: ${motivo}`,
    );
  },

  async notificarCambioEstado(
    solicitud: SolicitudExpandida,
    destinatario: UsuarioRow,
    motivo: string | null,
    remitente: UsuarioRow,
  ): Promise<void> {
    const { titulo, mensaje } = obtenerContenidoNotificacion(solicitud, motivo);
    await armarNotificacion(
      remitente,
      destinatario.id,
      obtenerTipoNotificacion(solicitud.solicitud.estado),
      solicitud.solicitud.id,
      titulo,
      mensaje,
    );
  },

  async notificarAsignacionRecurso(
    solicitud: SolicitudExpandida,
    destinatario: UsuarioRow,
    remitente: UsuarioRow,
  ): Promise<void> {
    await armarNotificacion(
      remitente,
      destinatario.id,
      'ASIGNACION_RECURSO',
      solicitud.solicitud.id,
      'Recurso físico asignado',
      `Se ha asignado el recurso ${solicitud.recursoFisico?.nombre ?? ''} para la consulta ${solicitud.solicitud.numeroConsulta}.\nConsulta los detalles de tu solicitud para conocer la información actualizada.`,
    );
  },

  async notificarReasignacion(
    solicitud: SolicitudExpandida,
    nuevoDocente: UsuarioRow,
    remitente: UsuarioRow,
  ): Promise<void> {
    await armarNotificacion(
      remitente,
      nuevoDocente.id,
      'REASIGNACION',
      solicitud.solicitud.id,
      'Reasignación de consulta',
      `Una nueva solicitud de consulta con el número ${solicitud.solicitud.numeroConsulta} le ha sido asignada.\nRevisa los detalles de la solicitud para gestionar su atención.`,
    );
  },

  async notificarComentario(
    comentario: ComentarioExpandido,
    destinatario: UsuarioRow,
    remitente: UsuarioRow,
  ): Promise<void> {
    await armarNotificacion(
      remitente,
      destinatario.id,
      'COMENTARIO',
      comentario.solicitud.id,
      `Nuevo comentario en la consulta ${comentario.solicitud.numeroConsulta}`,
      `${comentario.autor.nombre} ${comentario.autor.apellido} \nha agregado un nuevo comentario: ${comentario.comentario.contenido}`,
    );
  },

  async listarNotificaciones(usuario: UsuarioRow) {
    const rows = await notificacionRepository.findAllByDestinatarioOrderByFechaCreacionDesc(usuario.id);
    return rows.map(toNotificacionResponse);
  },

  async contarNotificacionesNoLeidas(usuario: UsuarioRow): Promise<number> {
    return notificacionRepository.countByDestinatarioAndLeidaFalse(usuario.id);
  },

  async marcarComoLeida(id: number, usuario: UsuarioRow) {
    const notificacion = await notificacionRepository.findById(id);
    if (!notificacion) {
      throw new NotFoundError('Notificación no encontrada.');
    }
    if (notificacion.destinatario.id !== usuario.id) {
      throw new BadRequestError('Esta notificación no le pertenece.');
    }

    await notificacionRepository.update(id, { leida: true });
    const actualizada = await notificacionRepository.findById(id);
    return toNotificacionResponse(actualizada!);
  },
};
