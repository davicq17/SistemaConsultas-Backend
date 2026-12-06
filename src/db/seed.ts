import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from './index.js';
import { usuarioRepository } from '../repositories/usuario.repository.js';

const CORREO_ADMIN = 'admin@test.com';
const PASSWORD_ADMIN = 'Admin1234';

async function main(): Promise<void> {
  const existente = await usuarioRepository.findByCorreoActivo(CORREO_ADMIN);
  if (existente) {
    console.log(`El usuario administrador "${CORREO_ADMIN}" ya existe. No se modificó el seed.`);
    return;
  }

  const password = await bcrypt.hash(PASSWORD_ADMIN, 10);
  const usuario = await usuarioRepository.create({
    identificacion: 'ADMIN0001',
    nombre: 'Admin Sistema',
    apellido: 'Sistema',
    correo: CORREO_ADMIN,
    password,
    rol: 'ADMINISTRADOR',
    programaId: null,
    activo: true,
    fechaCreacion: new Date().toISOString().slice(0, 19).replace('T', ' '),
  });

  console.log(`Administrador creado: ${CORREO_ADMIN} (id ${usuario.id}).`);
}

void main()
  .catch((error) => {
    console.error('Error en el seed del administrador:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
