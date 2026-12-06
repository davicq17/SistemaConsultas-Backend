import { z } from 'zod';
import {
  ESTADOS_SOLICITUD,
  PRIORIDADES_SOLICITUD,
  ROLES,
  TIPOS_RECURSO_FISICO,
} from '../types/enums.js';

function requiredText(requiredMessage: string, max?: number, maxMessage?: string) {
  let schema = z.string({
    required_error: requiredMessage,
    invalid_type_error: requiredMessage,
  });
  if (max !== undefined) {
    schema = schema.max(max, maxMessage ?? requiredMessage);
  }
  return schema.refine((value) => value.trim().length > 0, { message: requiredMessage });
}

const dateString = z
  .string({
    required_error: 'La fecha de consulta es obligatoria',
    invalid_type_error: 'La fecha de consulta es obligatoria',
  })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato YYYY-MM-DD')
  .refine((value) => {
    const fecha = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === value;
  }, 'La fecha no es válida');

const timeString = z
  .string({
    required_error: 'La hora de consulta es obligatoria',
    invalid_type_error: 'La hora de consulta es obligatoria',
  })
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'La hora debe tener el formato HH:mm o HH:mm:ss')
  .refine((value) => {
    const [horas, minutos, segundos] = value.split(':').map(Number);
    return (
      horas >= 0 &&
      horas <= 23 &&
      minutos >= 0 &&
      minutos <= 59 &&
      (segundos === undefined || (segundos >= 0 && segundos <= 59))
    );
  }, 'La hora no es válida');

const email = z
  .string({ required_error: 'El correo es obligatorio', invalid_type_error: 'El correo es obligatorio' })
  .min(1, 'El correo es obligatorio')
  .email('Debe ingresar un correo válido');

const emailRegistro = z
  .string({ required_error: 'El correo es obligatorio', invalid_type_error: 'El correo es obligatorio' })
  .min(1, 'El correo es obligatorio')
  .email('El correo no tiene un formato válido');

const idNumber = z
  .number({
    required_error: 'Este campo es obligatorio',
    invalid_type_error: 'Debe ser un número entero',
  })
  .int('Debe ser un número entero');

function requiredId(message: string) {
  return z
    .number({ required_error: message, invalid_type_error: 'Debe ser un número entero' })
    .int('Debe ser un número entero');
}

function requiredEnum<T extends readonly [string, ...string[]]>(
  values: T,
  requiredMessage: string,
  invalidMessage: string,
) {
  return z.enum(values, {
    errorMap: (issue) => {
      if (issue.code === 'invalid_type' && issue.received === 'undefined') {
        return { message: requiredMessage };
      }
      return { message: invalidMessage };
    },
  });
}

/* ============================ AUTH ============================ */

export const loginSchema = z.object({
  correo: z.string({
    required_error: 'El correo es obligatorio',
    invalid_type_error: 'El correo es obligatorio',
  }),
  password: z.string({
    required_error: 'La contraseña es obligatoria',
    invalid_type_error: 'La contraseña es obligatoria',
  }),
});

export const forgotPasswordSchema = z.object({
  correo: email,
});

export const resetPasswordSchema = z.object({
  token: requiredText('El token es obligatorio'),
  nuevaPassword: z
    .string({
      required_error: 'La nueva contraseña es obligatoria',
      invalid_type_error: 'La nueva contraseña es obligatoria',
    })
    .min(1, 'La nueva contraseña es obligatoria')
    .min(8, 'La contraseña debe tener entre 8 y 100 caracteres')
    .max(100, 'La contraseña debe tener entre 8 y 100 caracteres'),
});

/* ============================ USUARIO ============================ */

const registroBaseSchema = z.object({
  identificacion: requiredText(
    'La identificación es obligatoria',
    20,
    'La identificación no puede superar los 20 caracteres',
  ),
  nombre: requiredText('El nombre es obligatorio', 100, 'El nombre no puede superar los 100 caracteres'),
  apellido: requiredText(
    'El apellido es obligatorio',
    100,
    'El apellido no puede superar los 100 caracteres',
  ),
  correo: emailRegistro,
  password: z
    .string({
      required_error: 'La contraseña es obligatoria',
      invalid_type_error: 'La contraseña es obligatoria',
    })
    .min(1, 'La contraseña es obligatoria')
    .min(8, 'La contraseña debe tener entre 8 y 100 caracteres')
    .max(100, 'La contraseña debe tener entre 8 y 100 caracteres'),
});

export const registroPublicoSchema = registroBaseSchema;

export const registroUsuarioSchema = registroBaseSchema.extend({
  rol: requiredEnum(ROLES, 'El rol es obligatorio', 'El rol no es válido'),
  programaId: idNumber.optional().nullable(),
});

export const updateUsuarioSchema = z.object({
  nombre: requiredText('El nombre es obligatorio', 100, 'El nombre no puede superar los 100 caracteres'),
  apellido: requiredText(
    'El apellido es obligatorio',
    100,
    'El apellido no puede superar los 100 caracteres',
  ),
  correo: emailRegistro,
  programaId: idNumber.optional().nullable(),
});

/* ============================ PROGRAMA ============================ */

const programaNombre = requiredText(
  'El nombre del programa es obligatorio',
  100,
  'El nombre debe tener entre 4 y 100 caracteres',
).refine((value) => value.length >= 4, {
  message: 'El nombre debe tener entre 4 y 100 caracteres',
});

export const registroProgramaSchema = z.object({
  nombre: programaNombre,
});

export const updateProgramaSchema = z.object({
  nombre: programaNombre,
});

/* ============================ MODULO ============================ */

const moduloNombre = requiredText(
  'El nombre es obligatorio',
  100,
  'El nombre debe tener entre 3 y 100 caracteres',
).refine((value) => value.length >= 3, {
  message: 'El nombre debe tener entre 3 y 100 caracteres',
});

const moduloDescripcion = requiredText(
  'La descripción es obligatoria',
  500,
  'La descripcion debe tener entre 10 y 500 caracteres',
).refine((value) => value.length >= 10, {
  message: 'La descripcion debe tener entre 10 y 500 caracteres',
});

export const registroModuloSchema = z.object({
  nombre: moduloNombre,
  descripcion: moduloDescripcion,
});

export const updateModuloSchema = z.object({
  nombre: moduloNombre,
  descripcion: moduloDescripcion,
});

/* ============================ SEDE ============================ */

const sedeNombre = requiredText(
  'el nombre es obligatorio.',
  100,
  'El nombre debe tener entre 3 y 100 caracteres.',
).refine((value) => value.length >= 3, {
  message: 'El nombre debe tener entre 3 y 100 caracteres.',
});

export const registroSedeSchema = z.object({
  nombre: sedeNombre,
});

export const updateSedeSchema = z.object({
  nombre: sedeNombre,
});

/* ============================ BLOQUE ============================ */

const bloqueNombre = requiredText(
  'El nombre es obligatorio.',
  100,
  'El nombre debe tener entre 1 y 100 caracteres.',
);

export const registroBloqueSchema = z.object({
  nombre: bloqueNombre,
  sedeId: requiredId('El ID de la sede es obligatorio.'),
});

export const updateBloqueSchema = z.object({
  nombre: bloqueNombre,
});

/* ============================ RECURSO FISICO ============================ */

const recursoNombre = requiredText(
  'El nombre es obligatorio',
  100,
  'El nombre debe tener entre 1 y 100 caracteres.',
);

export const registroRecursoFisicoSchema = z.object({
  nombre: recursoNombre,
  tipo: requiredEnum(
    TIPOS_RECURSO_FISICO,
    'El tipo es obligatorio',
    'El tipo no es válido',
  ),
  bloqueId: requiredId('El ID del bloque es obligatorio.'),
});

export const updateRecursoFisicoSchema = z.object({
  nombre: requiredText(
    'El nombre es obligatorio.',
    100,
    'El nombre debe tener entre 1 y 100 caracteres.',
  ),
});

/* ============================ SOLICITUD ============================ */

export const registroSolicitudSchema = z.object({
  prioridad: requiredEnum(
    PRIORIDADES_SOLICITUD,
    'La prioridad es obligatoria',
    'La prioridad no es válida',
  ),
  asunto: requiredText(
    'El asunto es obligatorio.',
    100,
    'El asunto debe tener entre 1 y 100 caracteres.',
  ),
  descripcion: requiredText('La descripción no puede estar vacía'),
  fechaConsulta: dateString,
  horaConsulta: timeString,
  docenteId: requiredId('El ID del docente es obligatorio.'),
  moduloId: requiredId('El ID del módulo es obligatorio.'),
});

export const updateSolicitudSchema = z.object({
  prioridad: requiredEnum(
    PRIORIDADES_SOLICITUD,
    'La prioridad es obligatoria',
    'La prioridad no es válida',
  ),
  asunto: requiredText(
    'El asunto es obligatorio.',
    100,
    'El asunto debe tener entre 1 y 100 caracteres.',
  ),
  descripcion: requiredText('La descripción no puede estar vacía'),
  fechaConsulta: dateString,
  horaConsulta: timeString,
  moduloId: requiredId('El ID del módulo es obligatorio.'),
  motivo: z.string().optional().nullable(),
});

export const asignarRecursoFisicoSchema = z.object({
  recursoFisicoId: requiredId('El ID del recurso es obligatorio.'),
});

export const cambiarEstadoSolicitudSchema = z.object({
  estado: requiredEnum(
    ESTADOS_SOLICITUD,
    'El estado es obligatorio',
    'El estado no es válido',
  ),
  motivo: z.string().optional().nullable(),
});

export const reasignarDocenteSchema = z.object({
  docenteId: requiredId('El ID del docente es obligatorio.'),
});

/* ============================ COMENTARIO ============================ */

export const registroComentarioSchema = z.object({
  contenido: requiredText('El comentario debe tener contenido.'),
  solicitudConsultaId: requiredId('La solicitud de consultas es obligatoria.'),
});

export const updateComentarioSchema = z.object({
  contenido: requiredText('El comentario debe tener contenido.'),
});

export type LoginRequest = z.infer<typeof loginSchema>;
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordRequest = z.infer<typeof resetPasswordSchema>;
export type RegistroUsuarioRequest = z.infer<typeof registroUsuarioSchema>;
export type RegistroPublicoRequest = Omit<RegistroUsuarioRequest, 'rol'>;
export type UpdateUsuarioRequest = z.infer<typeof updateUsuarioSchema>;
export type RegistroProgramaRequest = z.infer<typeof registroProgramaSchema>;
export type UpdateProgramaRequest = z.infer<typeof updateProgramaSchema>;
export type RegistroModuloRequest = z.infer<typeof registroModuloSchema>;
export type UpdateModuloRequest = z.infer<typeof updateModuloSchema>;
export type RegistroSedeRequest = z.infer<typeof registroSedeSchema>;
export type UpdateSedeRequest = z.infer<typeof updateSedeSchema>;
export type RegistroBloqueRequest = z.infer<typeof registroBloqueSchema>;
export type UpdateBloqueRequest = z.infer<typeof updateBloqueSchema>;
export type RegistroRecursoFisicoRequest = z.infer<typeof registroRecursoFisicoSchema>;
export type UpdateRecursoFisicoRequest = z.infer<typeof updateRecursoFisicoSchema>;
export type RegistroSolicitudRequest = z.infer<typeof registroSolicitudSchema>;
export type UpdateSolicitudRequest = z.infer<typeof updateSolicitudSchema>;
export type AsignarRecursoFisicoRequest = z.infer<typeof asignarRecursoFisicoSchema>;
export type CambiarEstadoSolicitudRequest = z.infer<typeof cambiarEstadoSolicitudSchema>;
export type ReasignarDocenteRequest = z.infer<typeof reasignarDocenteSchema>;
export type RegistroComentarioRequest = z.infer<typeof registroComentarioSchema>;
export type UpdateComentarioRequest = z.infer<typeof updateComentarioSchema>;
