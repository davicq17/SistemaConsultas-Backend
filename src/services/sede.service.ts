import type { RegistroSedeRequest, UpdateSedeRequest } from '../dto/index.js';
import { toSedeResponse } from '../mappers/index.js';
import { sedeRepository } from '../repositories/catalog.repository.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';

export const sedeService = {
  async registrarSede(request: RegistroSedeRequest) {
    if (await sedeRepository.existsByNombreActivo(request.nombre)) {
      throw new BadRequestError('Ya existe una sede con ese nombre.');
    }

    const sede = await sedeRepository.create({
      nombre: request.nombre,
      activo: true,
    });

    return toSedeResponse(sede);
  },

  async listarSedes() {
    const sedes = await sedeRepository.findAllActivo();
    return sedes.map(toSedeResponse);
  },

  async obtenerSedePorId(id: number) {
    const sede = await sedeRepository.findByIdActivo(id);
    if (!sede) {
      throw new NotFoundError('Sede no encontrada.');
    }
    return toSedeResponse(sede);
  },

  async actualizarSede(id: number, request: UpdateSedeRequest) {
    const sede = await sedeRepository.findByIdActivo(id);
    if (!sede) {
      throw new NotFoundError('Sede no encontrada.');
    }

    if (sede.nombre !== request.nombre) {
      const existente = await sedeRepository.findByNombreActivo(request.nombre);
      if (existente && existente.id !== sede.id) {
        throw new BadRequestError('Ya existe una sede con ese nombre.');
      }
    }

    const actualizado = await sedeRepository.update(id, { nombre: request.nombre });
    return toSedeResponse(actualizado!);
  },

  async eliminarSede(id: number): Promise<void> {
    const sede = await sedeRepository.findByIdActivo(id);
    if (!sede) {
      throw new NotFoundError('Sede no encontrada.');
    }

    await sedeRepository.update(id, { activo: false });
  },
};
