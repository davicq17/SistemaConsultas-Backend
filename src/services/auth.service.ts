import { comparePassword, hashPassword } from '../config/password.js';
import { generarToken } from '../config/jwt.js';
import type { UsuarioRow } from '../db/schema.js';
import type {
  ForgotPasswordRequest,
  LoginRequest,
  RegistroPublicoRequest,
  RegistroUsuarioRequest,
  ResetPasswordRequest,
} from '../dto/index.js';
import { Rol } from '../types/enums.js';
import { toUsuarioResponse } from '../mappers/index.js';
import { programaRepository } from '../repositories/catalog.repository.js';
import { passwordResetTokenRepository } from '../repositories/password-reset-token.repository.js';
import { usuarioRepository } from '../repositories/usuario.repository.js';
import { addMinutesTimestamp, nowTimestamp } from '../utils/date.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../utils/http-error.js';
import { emailService } from './email.service.js';

export const authService = {
  /**
   * Registra un usuario nuevo. El registro publico siempre crea el rol
   * ESTUDIANTE; el rol puede solo asignarse despues por un usuario ADMINISTRADOR.
   */
  async registrar(request: RegistroPublicoRequest, rol: Rol = 'ESTUDIANTE'): Promise<UsuarioRow> {
    if (await usuarioRepository.existsByCorreoActivo(request.correo)) {
      throw new BadRequestError('El correo ya está registrado');
    }

    if (await usuarioRepository.existsByIdentificacionActivo(request.identificacion)) {
      throw new BadRequestError('La identificación ya está registrada.');
    }

    let programaId: number | null = null;
    if (request.programaId !== undefined && request.programaId !== null) {
      const programa = await programaRepository.findById(request.programaId);
      if (!programa) {
        throw new NotFoundError('Programa académico no encontrado');
      }
      programaId = programa.id;
    }

    const password = await hashPassword(request.password);

    return await usuarioRepository.create({
      identificacion: request.identificacion,
      nombre: request.nombre,
      apellido: request.apellido,
      correo: request.correo,
      password,
      rol,
      programaId,
      activo: true,
      fechaCreacion: nowTimestamp(),
    });
  },

  async crearUsuario(request: RegistroUsuarioRequest): Promise<ReturnType<typeof toUsuarioResponse>> {
    const usuario = await authService.registrar(request, request.rol);

    const filas = await usuarioRepository.findAllActivoConPrograma();
    const fila = filas.find((item) => item.usuario.id === usuario.id);

    if (!fila) {
      throw new NotFoundError('Usuario no encontrado.');
    }

    return toUsuarioResponse(fila);
  },

  async login(request: LoginRequest) {
    const usuario = await usuarioRepository.findByCorreoActivo(request.correo);
    if (!usuario) {
      throw new UnauthorizedError('Credenciales incorrectas.');
    }

    const passwordValida = await comparePassword(request.password, usuario.password);
    if (!passwordValida) {
      throw new UnauthorizedError('Credenciales incorrectas.');
    }

    const token = await generarToken(usuario.correo);

    return {
      token,
      id_usuario: usuario.id,
      correo: usuario.correo,
      nombre: `${usuario.nombre} ${usuario.apellido}`,
      rol: usuario.rol,
      tipo: 'Bearer',
    };
  },

  async forgotPassword(request: ForgotPasswordRequest): Promise<void> {
    const usuario = await usuarioRepository.findByCorreoActivo(request.correo);
    if (!usuario) {
      throw new BadRequestError('No existe un usuario registrado con ese correo.');
    }

    await passwordResetTokenRepository.deleteByUsuario(usuario.id);

    const token = crypto.randomUUID();

    await passwordResetTokenRepository.create({
      token,
      usuarioId: usuario.id,
      fechaExpiracion: addMinutesTimestamp(30),
      utilizado: false,
    });

    await emailService.enviarCorreo(
      usuario.correo,
      'Recuperación de contraseña',
      `Hola ${usuario.nombre},

Has solicitado recuperar tu contraseña.

Utiliza el siguiente token para restablecerla:

${token}

Este token expira en 30 minutos.`,
    );
  },

  async resetPassword(request: ResetPasswordRequest): Promise<void> {
    const passwordResetToken = await passwordResetTokenRepository.findByToken(request.token);
    if (!passwordResetToken) {
      throw new BadRequestError('El token no es válido.');
    }

    if (passwordResetToken.utilizado) {
      throw new BadRequestError('El token ya fue utilizado.');
    }

    if (passwordResetToken.fechaExpiracion < nowTimestamp()) {
      throw new BadRequestError('El token ha expirado.');
    }

    const usuario = await usuarioRepository.findById(passwordResetToken.usuarioId);
    if (!usuario) {
      throw new NotFoundError('Usuario no encontrado');
    }

    const password = await hashPassword(request.nuevaPassword);
    await usuarioRepository.update(usuario.id, { password });
    await passwordResetTokenRepository.update(passwordResetToken.id, { utilizado: true });
  },
};
