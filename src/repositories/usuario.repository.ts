import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { programasAcademicos, usuarios } from '../db/schema.js';

export const usuarioRepository = {
  async findByCorreoActivo(correo: string) {
    const rows = await db
      .select()
      .from(usuarios)
      .where(and(eq(usuarios.correo, correo), eq(usuarios.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async existsByCorreoActivo(correo: string): Promise<boolean> {
    const rows = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(and(eq(usuarios.correo, correo), eq(usuarios.activo, true)))
      .limit(1);
    return rows.length > 0;
  },

  async existsByIdentificacionActivo(identificacion: string): Promise<boolean> {
    const rows = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(and(eq(usuarios.identificacion, identificacion), eq(usuarios.activo, true)))
      .limit(1);
    return rows.length > 0;
  },

  findAllActivoConPrograma() {
    return db
      .select({ usuario: usuarios, programa: programasAcademicos })
      .from(usuarios)
      .leftJoin(programasAcademicos, eq(usuarios.programaId, programasAcademicos.id))
      .where(eq(usuarios.activo, true));
  },

  async findByIdActivoConPrograma(id: number) {
    const rows = await db
      .select({ usuario: usuarios, programa: programasAcademicos })
      .from(usuarios)
      .leftJoin(programasAcademicos, eq(usuarios.programaId, programasAcademicos.id))
      .where(and(eq(usuarios.id, id), eq(usuarios.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findById(id: number) {
    const rows = await db.select().from(usuarios).where(eq(usuarios.id, id)).limit(1);
    return rows[0] ?? null;
  },

  async findByIdActivo(id: number) {
    const rows = await db
      .select()
      .from(usuarios)
      .where(and(eq(usuarios.id, id), eq(usuarios.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async create(values: typeof usuarios.$inferInsert) {
    const [row] = await db.insert(usuarios).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof usuarios.$inferInsert>) {
    const [row] = await db.update(usuarios).set(values).where(eq(usuarios.id, id)).returning();
    return row;
  },
};
