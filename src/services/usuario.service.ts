import type { RegistroUsuarioRequest, UpdateUsuarioRequest } from '../dto/index.js';
import { toUsuarioResponse } from '../mappers/index.js';
import { authService } from './auth.service.js';
import { programaRepository } from '../repositories/catalog.repository.js';
import { usuarioRepository } from '../repositories/usuario.repository.js';
import type { UsuarioRow } from '../db/schema.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/http-error.js';

export const usuarioService = {
  async crearUsuario(request: RegistroUsuarioRequest) {
    return authService.crearUsuario(request);
  },

  async listarUsuarios(usuario: UsuarioRow) {
    const filas = await usuarioRepository.findAllActivoConPrograma();

    const activos =
      usuario.rol === 'ADMINISTRADOR'
        ? filas
        : filas.filter((fila) => fila.usuario.rol === 'DOCENTE');

    return activos.map(toUsuarioResponse);
  },

  async obtenerUsuarioPorId(id: number, usuario: UsuarioRow) {
    const esAdministrador = usuario.rol === 'ADMINISTRADOR';
    const esPropioUsuario = usuario.id === id;

    if (!esAdministrador && !esPropioUsuario) {
      throw new ForbiddenError('Acceso denegado.');
    }

    const row = await usuarioRepository.findByIdActivoConPrograma(id);
    if (!row) {
      throw new NotFoundError('Usuario no encontrado.');
    }

    return toUsuarioResponse(row);
  },

  async actualizarUsuario(id: number, request: UpdateUsuarioRequest) {
    const usuario = await usuarioRepository.findByIdActivo(id);
    if (!usuario) {
      throw new NotFoundError('Usuario no encontrado.');
    }

    if (usuario.correo !== request.correo) {
      const usuarioConCorreo = await usuarioRepository.findByCorreoActivo(request.correo);
      if (usuarioConCorreo && usuarioConCorreo.id !== usuario.id) {
        throw new BadRequestError('El correo ya está registrado.');
      }
    }

    let programaId: number | null = null;
    if (request.programaId !== undefined && request.programaId !== null) {
      const programa = await programaRepository.findById(request.programaId);
      if (!programa) {
        throw new BadRequestError('El programa académico no existe.');
      }
      programaId = programa.id;
    }

    await usuarioRepository.update(id, {
      nombre: request.nombre,
      apellido: request.apellido,
      correo: request.correo,
      programaId,
    });

    const actualizado = await usuarioRepository.findByIdActivoConPrograma(id);
    return toUsuarioResponse(actualizado!);
  },

  async eliminarUsuario(id: number): Promise<void> {
    const usuario = await usuarioRepository.findByIdActivo(id);
    if (!usuario) {
      throw new NotFoundError('Usuario no encontrado.');
    }

    await usuarioRepository.update(id, { activo: false });
  },
};
