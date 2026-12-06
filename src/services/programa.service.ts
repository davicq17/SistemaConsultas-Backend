import type { RegistroProgramaRequest, UpdateProgramaRequest } from '../dto/index.js';
import { toProgramaResponse } from '../mappers/index.js';
import { programaRepository } from '../repositories/catalog.repository.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';

export const programaService = {
  async registrarPrograma(request: RegistroProgramaRequest) {
    const existente = await programaRepository.findByNombreActivo(request.nombre);
    if (existente) {
      throw new BadRequestError('Ya existe un programa académico con ese nombre.');
    }

    const programa = await programaRepository.create({
      nombre: request.nombre,
      activo: true,
    });

    return toProgramaResponse(programa);
  },

  async listarProgramas() {
    const programas = await programaRepository.findAllActivo();
    return programas.map(toProgramaResponse);
  },

  async obtenerProgramaPorId(id: number) {
    const programa = await programaRepository.findByIdActivo(id);
    if (!programa) {
      throw new NotFoundError('Programa académico no encontrado.');
    }
    return toProgramaResponse(programa);
  },

  async actualizarPrograma(id: number, request: UpdateProgramaRequest) {
    const programa = await programaRepository.findByIdActivo(id);
    if (!programa) {
      throw new NotFoundError('Programa académico no encontrado.');
    }

    if (programa.nombre !== request.nombre) {
      const existente = await programaRepository.findByNombreActivo(request.nombre);
      if (existente && existente.id !== programa.id) {
        throw new BadRequestError('Ya existe un programa académico con ese nombre.');
      }
    }

    const actualizado = await programaRepository.update(id, { nombre: request.nombre });
    return toProgramaResponse(actualizado!);
  },

  async eliminarPrograma(id: number): Promise<void> {
    const programa = await programaRepository.findByIdActivo(id);
    if (!programa) {
      throw new NotFoundError('Programa académico no encontrado.');
    }

    await programaRepository.update(id, { activo: false });
  },
};
