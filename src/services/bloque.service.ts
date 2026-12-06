import type { RegistroBloqueRequest, UpdateBloqueRequest } from '../dto/index.js';
import { toBloqueResponse } from '../mappers/index.js';
import { bloqueRepository, sedeRepository } from '../repositories/catalog.repository.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';

export const bloqueService = {
  async registrarBloque(request: RegistroBloqueRequest) {
    const sede = await sedeRepository.findByIdActivo(request.sedeId);
    if (!sede) {
      throw new NotFoundError('La sede no existe.');
    }

    if (await bloqueRepository.existsByNombreSedeActivo(request.nombre, sede.id)) {
      throw new BadRequestError('Ya existe un bloque con ese nombre en esta sede.');
    }

    const bloque = await bloqueRepository.create({
      nombre: request.nombre,
      activo: true,
      sedeId: sede.id,
    });

    return toBloqueResponse({ bloque, sede });
  },

  async listarBloques() {
    const rows = await bloqueRepository.findAllActivoConSede();
    return rows.map(toBloqueResponse);
  },

  async obtenerBloquePorId(id: number) {
    const row = await bloqueRepository.findByIdActivoConSede(id);
    if (!row) {
      throw new NotFoundError('Bloque no encontrado.');
    }
    return toBloqueResponse(row);
  },

  async actualizarBloque(id: number, request: UpdateBloqueRequest) {
    const row = await bloqueRepository.findByIdActivoConSede(id);
    if (!row) {
      throw new NotFoundError('Bloque no encontrado.');
    }

    if (row.bloque.nombre !== request.nombre) {
      const existente = await bloqueRepository.findByNombreSedeActivo(
        request.nombre,
        row.bloque.sedeId,
      );
      if (existente && existente.id !== row.bloque.id) {
        throw new BadRequestError('Ya existe un bloque con ese nombre en esta sede.');
      }
    }

    const actualizado = await bloqueRepository.update(id, { nombre: request.nombre });
    return toBloqueResponse({ bloque: actualizado!, sede: row.sede });
  },

  async eliminarBloque(id: number): Promise<void> {
    const bloque = await bloqueRepository.findByIdActivo(id);
    if (!bloque) {
      throw new NotFoundError('Bloque no encontrado.');
    }

    await bloqueRepository.update(id, { activo: false });
  },
};
