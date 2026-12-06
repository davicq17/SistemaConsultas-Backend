import type { UsuarioRow } from '../db/schema.js';
import type { RegistroComentarioRequest, UpdateComentarioRequest } from '../dto/index.js';
import { toComentarioResponse, type SolicitudExpandida } from '../mappers/index.js';
import { comentarioRepository } from '../repositories/comentario.repository.js';
import { solicitudRepository } from '../repositories/solicitud.repository.js';
import { nowTimestamp } from '../utils/date.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';
import { eventoService } from './evento.service.js';
import { notificacionService } from './notificacion.service.js';

async function obtenerSolicitud(id: number): Promise<SolicitudExpandida> {
  const solicitud = await solicitudRepository.findById(id);
  if (!solicitud) {
    throw new NotFoundError('Solicitud no encontrada.');
  }
  return solicitud;
}

function validarParticipante(solicitud: SolicitudExpandida, usuario: UsuarioRow): void {
  if (
    usuario.id !== solicitud.solicitud.estudianteId &&
    usuario.id !== solicitud.solicitud.docenteId
  ) {
    throw new BadRequestError('El usuario no pertenece a esta solicitud.');
  }
}

export const comentarioService = {
  async registrarComentario(request: RegistroComentarioRequest, autor: UsuarioRow) {
    const solicitud = await obtenerSolicitud(request.solicitudConsultaId);
    validarParticipante(solicitud, autor);

    if (solicitud.solicitud.estado !== 'EN_PROCESO') {
      throw new BadRequestError('No puede comentar esta consulta.');
    }

    const creado = await comentarioRepository.create({
      contenido: request.contenido,
      fechaCreacion: nowTimestamp(),
      editado: false,
      autorId: autor.id,
      solicitudId: solicitud.solicitud.id,
    });

    const comentario = await comentarioRepository.findById(creado.id);
    const destinatario =
      autor.id === solicitud.solicitud.estudianteId ? solicitud.docente : solicitud.estudiante;

    await notificacionService.notificarComentario(comentario!, destinatario, autor);
    await eventoService.nuevoComentario(solicitud, autor);

    return toComentarioResponse(comentario!);
  },

  async obtenerComentarioPorId(id: number, usuario: UsuarioRow) {
    const comentario = await comentarioRepository.findById(id);
    if (!comentario) {
      throw new NotFoundError('Comentario no encontrado.');
    }

    const solicitud = await obtenerSolicitud(comentario.comentario.solicitudId);
    validarParticipante(solicitud, usuario);

    return toComentarioResponse(comentario);
  },

  async actualizarComentario(id: number, request: UpdateComentarioRequest, usuario: UsuarioRow) {
    const comentario = await comentarioRepository.findById(id);
    if (!comentario) {
      throw new NotFoundError('Comentario no encontrado.');
    }

    if (comentario.autor.id !== usuario.id) {
      throw new BadRequestError('Solo puedes editar tus propios comentarios.');
    }

    const solicitud = await obtenerSolicitud(comentario.comentario.solicitudId);

    if (solicitud.solicitud.estado !== 'EN_PROCESO') {
      throw new BadRequestError('No puede actualizar comentarios en esta consulta.');
    }

    await comentarioRepository.update(id, {
      contenido: request.contenido,
      editado: true,
    });

    const actualizado = await comentarioRepository.findById(id);
    return toComentarioResponse(actualizado!);
  },

  async listarComentariosPorSolicitud(solicitudId: number, usuario: UsuarioRow) {
    const solicitud = await obtenerSolicitud(solicitudId);
    validarParticipante(solicitud, usuario);

    const comentarios =
      await comentarioRepository.findAllBySolicitudOrderByFechaCreacionAsc(solicitudId);
    return comentarios.map(toComentarioResponse);
  },
};
