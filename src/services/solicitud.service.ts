import type { UsuarioRow } from '../db/schema.js';
import type {
  AsignarRecursoFisicoRequest,
  CambiarEstadoSolicitudRequest,
  ReasignarDocenteRequest,
  RegistroSolicitudRequest,
  UpdateSolicitudRequest,
} from '../dto/index.js';
import { toSolicitudResponse, type SolicitudExpandida } from '../mappers/index.js';
import {
  moduloRepository,
  recursoFisicoRepository,
} from '../repositories/catalog.repository.js';
import { solicitudRepository } from '../repositories/solicitud.repository.js';
import { usuarioRepository } from '../repositories/usuario.repository.js';
import type { EstadoSolicitud } from '../types/enums.js';
import { normalizeDate, normalizeTime, nowTimestamp, todayDate } from '../utils/date.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';
import { generarNumeroConsulta } from '../utils/numeroConsulta.js';
import { eventoService } from './evento.service.js';
import { notificacionService } from './notificacion.service.js';

async function obtenerSolicitud(id: number): Promise<SolicitudExpandida> {
  const solicitud = await solicitudRepository.findById(id);
  if (!solicitud) {
    throw new NotFoundError('Solicitud no encontrada.');
  }
  return solicitud;
}

async function obtenerDocente(id: number): Promise<UsuarioRow> {
  const usuario = await usuarioRepository.findByIdActivo(id);
  if (!usuario) {
    throw new NotFoundError('Docente no encontrado.');
  }
  if (usuario.rol !== 'DOCENTE') {
    throw new BadRequestError('El usuario indicado no tiene el rol DOCENTE.');
  }
  return usuario;
}

async function obtenerModulo(id: number) {
  const modulo = await moduloRepository.findByIdActivo(id);
  if (!modulo) {
    throw new NotFoundError('Módulo no encontrado.');
  }
  return modulo;
}

async function obtenerRecursoFisico(id: number) {
  const recurso = await recursoFisicoRepository.findByIdActivo(id);
  if (!recurso) {
    throw new NotFoundError('Recurso físico no encontrado.');
  }
  return recurso;
}

function obtenerDestinatario(solicitud: SolicitudExpandida, usuarioActual: UsuarioRow): UsuarioRow {
  if (usuarioActual.id === solicitud.solicitud.estudianteId) {
    return solicitud.docente;
  }
  if (usuarioActual.id === solicitud.solicitud.docenteId) {
    return solicitud.estudiante;
  }
  throw new BadRequestError('El usuario no pertenece a esta solicitud.');
}

function validarAccesoSolicitud(solicitud: SolicitudExpandida, usuario: UsuarioRow): void {
  if (usuario.rol === 'ADMINISTRADOR') {
    return;
  }

  if (
    usuario.id !== solicitud.solicitud.estudianteId &&
    usuario.id !== solicitud.solicitud.docenteId
  ) {
    throw new BadRequestError('El usuario no pertenece a esta solicitud.');
  }
}

function validarEstado(solicitud: SolicitudExpandida): boolean {
  return (
    solicitud.solicitud.estado === 'EN_PROCESO' || solicitud.solicitud.estado === 'PENDIENTE'
  );
}

function validarMotivo(estado: EstadoSolicitud, motivo: string | null | undefined): void {
  if (estado === 'RECHAZADA' || estado === 'CANCELADA') {
    if (!motivo || motivo.trim().length === 0) {
      throw new BadRequestError(`Debe indicar un motivo para ${estado}.`);
    }
  }
}

function validarCambioEstado(estadoActual: EstadoSolicitud, nuevoEstado: EstadoSolicitud): void {
  if (estadoActual === nuevoEstado) {
    throw new BadRequestError(`La solicitud ya se encuentra en estado ${estadoActual}.`);
  }

  const estadosPermitidos: Record<EstadoSolicitud, EstadoSolicitud[]> = {
    PENDIENTE: ['EN_PROCESO', 'RECHAZADA', 'CANCELADA'],
    EN_PROCESO: ['RESUELTA', 'CANCELADA'],
    RECHAZADA: [],
    CANCELADA: [],
    RESUELTA: [],
  };

  if (!estadosPermitidos[estadoActual].includes(nuevoEstado)) {
    throw new BadRequestError(
      `No se puede cambiar el estado de ${estadoActual} a ${nuevoEstado}`,
    );
  }
}

export const solicitudService = {
  async registrar(request: RegistroSolicitudRequest, usuario: UsuarioRow) {
    const fechaConsulta = normalizeDate(request.fechaConsulta);
    if (fechaConsulta < todayDate()) {
      throw new BadRequestError(
        'La fecha de la consulta no puede ser anterior a la fecha actual.',
      );
    }

    if (usuario.rol !== 'ESTUDIANTE') {
      throw new BadRequestError('El usuario indicado no tiene el rol ESTUDIANTE.');
    }

    const docente = await obtenerDocente(request.docenteId);
    const modulo = await obtenerModulo(request.moduloId);
    const ultimoId = await solicitudRepository.obtenerUltimoIdRegistrado();
    const numeroConsulta = generarNumeroConsulta(ultimoId);

    const creada = await solicitudRepository.create({
      numeroConsulta,
      estado: 'PENDIENTE',
      prioridad: request.prioridad,
      asunto: request.asunto,
      descripcion: request.descripcion,
      fechaCreacion: nowTimestamp(),
      fechaConsulta,
      horaConsulta: normalizeTime(request.horaConsulta),
      estudianteId: usuario.id,
      docenteId: docente.id,
      moduloId: modulo.id,
      recursoFisicoId: null,
    });

    const solicitud = await obtenerSolicitud(creada.id);

    await notificacionService.notificarNuevaSolicitud(solicitud, usuario);
    await eventoService.nuevaSolicitud(solicitud, usuario);

    return toSolicitudResponse(solicitud);
  },

  async obtenerPorId(id: number, usuario: UsuarioRow) {
    const solicitud = await obtenerSolicitud(id);
    validarAccesoSolicitud(solicitud, usuario);
    return toSolicitudResponse(solicitud);
  },

  async listarTodas() {
    const solicitudes = await solicitudRepository.findAll();
    return solicitudes.map(toSolicitudResponse);
  },

  async listarMisSolicitudes(usuario: UsuarioRow) {
    const solicitudes = await solicitudRepository.findAllByEstudianteOrDocente(usuario.id);
    return solicitudes.map(toSolicitudResponse);
  },

  async listarParaUsuario(usuario: UsuarioRow) {
    const solicitudes =
      usuario.rol === 'ADMINISTRADOR'
        ? await solicitudRepository.findAll()
        : await solicitudRepository.findAllByEstudianteOrDocente(usuario.id);
    return solicitudes.map(toSolicitudResponse);
  },

  async actualizar(id: number, request: UpdateSolicitudRequest, usuarioActual: UsuarioRow) {
    const fechaConsulta = normalizeDate(request.fechaConsulta);
    const horaConsulta = normalizeTime(request.horaConsulta);

    if (fechaConsulta < todayDate()) {
      throw new BadRequestError(
        'La fecha de la consulta no puede ser anterior a la fecha actual.',
      );
    }

    const solicitud = await obtenerSolicitud(id);
    const modulo = await obtenerModulo(request.moduloId);
    const fechaAnterior = solicitud.solicitud.fechaConsulta;
    const horaAnterior = solicitud.solicitud.horaConsulta;
    const destinatario = obtenerDestinatario(solicitud, usuarioActual);

    const cambioAgenda = fechaAnterior !== fechaConsulta || horaAnterior !== horaConsulta;

    if (cambioAgenda && (!request.motivo || request.motivo.trim().length === 0)) {
      throw new BadRequestError(
        'Debe indicar un motivo cuando se modifica la fecha o la hora de la consulta.',
      );
    }

    await solicitudRepository.update(id, {
      prioridad: request.prioridad,
      asunto: request.asunto,
      descripcion: request.descripcion,
      fechaConsulta,
      horaConsulta,
      moduloId: modulo.id,
    });

    const actualizada = await obtenerSolicitud(id);

    if (
      fechaAnterior !== actualizada.solicitud.fechaConsulta ||
      horaAnterior !== actualizada.solicitud.horaConsulta
    ) {
      await notificacionService.notificarCambioAgenda(
        actualizada,
        destinatario,
        request.motivo ?? '',
        usuarioActual,
      );
      await eventoService.cambioAgenda(actualizada, usuarioActual);
    }

    return toSolicitudResponse(actualizada);
  },

  async asignarRecursoFisico(
    id: number,
    request: AsignarRecursoFisicoRequest,
    usuarioActual: UsuarioRow,
  ) {
    const solicitud = await obtenerSolicitud(id);

    if (!validarEstado(solicitud)) {
      throw new BadRequestError('No se puede asignar un recurso físico a esta consulta.');
    }

    const recurso = await obtenerRecursoFisico(request.recursoFisicoId);
    await solicitudRepository.update(id, { recursoFisicoId: recurso.id });

    const actualizada = await obtenerSolicitud(id);

    await notificacionService.notificarAsignacionRecurso(
      actualizada,
      actualizada.estudiante,
      usuarioActual,
    );
    await eventoService.asignacionRecurso(actualizada, usuarioActual);

    return toSolicitudResponse(actualizada);
  },

  async cambiarEstado(
    id: number,
    request: CambiarEstadoSolicitudRequest,
    usuarioActual: UsuarioRow,
  ) {
    const solicitud = await obtenerSolicitud(id);
    validarCambioEstado(solicitud.solicitud.estado, request.estado);
    validarMotivo(request.estado, request.motivo);
    const destinatario = obtenerDestinatario(solicitud, usuarioActual);

    await solicitudRepository.update(id, { estado: request.estado });

    const actualizada = await obtenerSolicitud(id);

    await notificacionService.notificarCambioEstado(
      actualizada,
      destinatario,
      request.motivo ?? null,
      usuarioActual,
    );
    await eventoService.cambioEstado(actualizada, usuarioActual);

    return toSolicitudResponse(actualizada);
  },

  async reasignarDocente(
    id: number,
    request: ReasignarDocenteRequest,
    usuarioActual: UsuarioRow,
  ) {
    const solicitud = await obtenerSolicitud(id);

    if (!validarEstado(solicitud)) {
      throw new BadRequestError('No se puede reasignar esta consulta.');
    }

    const docente = await obtenerDocente(request.docenteId);
    await solicitudRepository.update(id, { docenteId: docente.id });

    const actualizada = await obtenerSolicitud(id);

    await notificacionService.notificarReasignacion(
      actualizada,
      actualizada.docente,
      usuarioActual,
    );
    await eventoService.reasignacion(actualizada, usuarioActual);

    return toSolicitudResponse(actualizada);
  },
};
