import type { RegistroRecursoFisicoRequest, UpdateRecursoFisicoRequest } from '../dto/index.js';
import { toRecursoFisicoResponse } from '../mappers/index.js';
import { bloqueRepository, recursoFisicoRepository } from '../repositories/catalog.repository.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';

export const recursoFisicoService = {
  async registrarRecursoFisico(request: RegistroRecursoFisicoRequest) {
    const bloque = await bloqueRepository.findByIdActivo(request.bloqueId);
    if (!bloque) {
      throw new NotFoundError('No existe ese bloque.');
    }

    if (await recursoFisicoRepository.existsByNombreBloqueActivo(request.nombre, bloque.id)) {
      throw new BadRequestError('Ya existe un RF con ese nombre en este bloque.');
    }

    const recurso = await recursoFisicoRepository.create({
      nombre: request.nombre,
      tipo: request.tipo,
      activo: true,
      bloqueId: bloque.id,
    });

    return toRecursoFisicoResponse({ recurso, bloque });
  },

  async listarRecursosFisicos() {
    const rows = await recursoFisicoRepository.findAllActivoConBloque();
    return rows.map(toRecursoFisicoResponse);
  },

  async obtenerRecursoFisicoPorId(id: number) {
    const row = await recursoFisicoRepository.findByIdActivoConBloque(id);
    if (!row) {
      throw new NotFoundError('Recurso físico no encontrado.');
    }
    return toRecursoFisicoResponse(row);
  },

  async actualizarRecursoFisico(id: number, request: UpdateRecursoFisicoRequest) {
    const row = await recursoFisicoRepository.findByIdActivoConBloque(id);
    if (!row) {
      throw new NotFoundError('Recurso físico no encontrado.');
    }

    if (row.recurso.nombre !== request.nombre) {
      const existente = await recursoFisicoRepository.findByNombreBloqueActivo(
        request.nombre,
        row.recurso.bloqueId,
      );
      if (existente && existente.id !== row.recurso.id) {
        throw new BadRequestError('Ya existe un recurso físico con ese nombre en este bloque.');
      }
    }

    const actualizado = await recursoFisicoRepository.update(id, { nombre: request.nombre });
    return toRecursoFisicoResponse({ recurso: actualizado!, bloque: row.bloque });
  },

  async eliminarRecursoFisico(id: number): Promise<void> {
    const recurso = await recursoFisicoRepository.findByIdActivo(id);
    if (!recurso) {
      throw new NotFoundError('Recurso físico no encontrado.');
    }

    await recursoFisicoRepository.update(id, { activo: false });
  },
};
