import type { RegistroModuloRequest, UpdateModuloRequest } from '../dto/index.js';
import { toModuloResponse } from '../mappers/index.js';
import { moduloRepository } from '../repositories/catalog.repository.js';
import { BadRequestError, NotFoundError } from '../utils/http-error.js';

export const moduloService = {
  async registrar(request: RegistroModuloRequest) {
    const existente = await moduloRepository.findByNombreActivo(request.nombre);
    if (existente) {
      throw new BadRequestError('Ya existe un módulo con ese nombre');
    }

    const modulo = await moduloRepository.create({
      nombre: request.nombre,
      descripcion: request.descripcion,
      activo: true,
    });

    return toModuloResponse(modulo);
  },

  async listarModulos() {
    const modulos = await moduloRepository.findAllActivo();
    return modulos.map(toModuloResponse);
  },

  async obtenerModuloPorId(id: number) {
    const modulo = await moduloRepository.findByIdActivo(id);
    if (!modulo) {
      throw new NotFoundError('Módulo no encontrado.');
    }
    return toModuloResponse(modulo);
  },

  async actualizarModulo(id: number, request: UpdateModuloRequest) {
    const modulo = await moduloRepository.findByIdActivo(id);
    if (!modulo) {
      throw new NotFoundError('Módulo no encontrado.');
    }

    if (modulo.nombre !== request.nombre) {
      const existente = await moduloRepository.findByNombreActivo(request.nombre);
      if (existente && existente.id !== modulo.id) {
        throw new BadRequestError('Ya existe un módulo con ese nombre.');
      }
    }

    const actualizado = await moduloRepository.update(id, {
      nombre: request.nombre,
      descripcion: request.descripcion,
    });
    return toModuloResponse(actualizado!);
  },

  async eliminarModulo(id: number): Promise<void> {
    const modulo = await moduloRepository.findByIdActivo(id);
    if (!modulo) {
      throw new NotFoundError('Módulo no encontrado.');
    }

    await moduloRepository.update(id, { activo: false });
  },
};
