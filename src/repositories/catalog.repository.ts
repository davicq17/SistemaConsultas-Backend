import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  bloques,
  modulos,
  programasAcademicos,
  recursosFisicos,
  sedes,
} from '../db/schema.js';

export const programaRepository = {
  findAllActivo() {
    return db.select().from(programasAcademicos).where(eq(programasAcademicos.activo, true));
  },

  async findByIdActivo(id: number) {
    const rows = await db
      .select()
      .from(programasAcademicos)
      .where(and(eq(programasAcademicos.id, id), eq(programasAcademicos.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findById(id: number) {
    const rows = await db
      .select()
      .from(programasAcademicos)
      .where(eq(programasAcademicos.id, id))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByNombreActivo(nombre: string) {
    const rows = await db
      .select()
      .from(programasAcademicos)
      .where(
        and(eq(programasAcademicos.nombre, nombre), eq(programasAcademicos.activo, true)),
      )
      .limit(1);
    return rows[0] ?? null;
  },

  async create(values: typeof programasAcademicos.$inferInsert) {
    const [row] = await db.insert(programasAcademicos).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof programasAcademicos.$inferInsert>) {
    const [row] = await db
      .update(programasAcademicos)
      .set(values)
      .where(eq(programasAcademicos.id, id))
      .returning();
    return row;
  },
};

export const moduloRepository = {
  findAllActivo() {
    return db.select().from(modulos).where(eq(modulos.activo, true));
  },

  async findByIdActivo(id: number) {
    const rows = await db
      .select()
      .from(modulos)
      .where(and(eq(modulos.id, id), eq(modulos.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByNombreActivo(nombre: string) {
    const rows = await db
      .select()
      .from(modulos)
      .where(and(eq(modulos.nombre, nombre), eq(modulos.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async create(values: typeof modulos.$inferInsert) {
    const [row] = await db.insert(modulos).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof modulos.$inferInsert>) {
    const [row] = await db.update(modulos).set(values).where(eq(modulos.id, id)).returning();
    return row;
  },
};

export const sedeRepository = {
  findAllActivo() {
    return db.select().from(sedes).where(eq(sedes.activo, true));
  },

  async findByIdActivo(id: number) {
    const rows = await db
      .select()
      .from(sedes)
      .where(and(eq(sedes.id, id), eq(sedes.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByNombreActivo(nombre: string) {
    const rows = await db
      .select()
      .from(sedes)
      .where(and(eq(sedes.nombre, nombre), eq(sedes.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async existsByNombreActivo(nombre: string): Promise<boolean> {
    const rows = await db
      .select({ id: sedes.id })
      .from(sedes)
      .where(and(eq(sedes.nombre, nombre), eq(sedes.activo, true)))
      .limit(1);
    return rows.length > 0;
  },

  async create(values: typeof sedes.$inferInsert) {
    const [row] = await db.insert(sedes).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof sedes.$inferInsert>) {
    const [row] = await db.update(sedes).set(values).where(eq(sedes.id, id)).returning();
    return row;
  },
};

export const bloqueRepository = {
  findAllActivoConSede() {
    return db
      .select({ bloque: bloques, sede: sedes })
      .from(bloques)
      .innerJoin(sedes, eq(bloques.sedeId, sedes.id))
      .where(eq(bloques.activo, true));
  },

  findAllBySedeActivo(sedeId: number) {
    return db
      .select()
      .from(bloques)
      .where(and(eq(bloques.sedeId, sedeId), eq(bloques.activo, true)));
  },

  async findByIdActivoConSede(id: number) {
    const rows = await db
      .select({ bloque: bloques, sede: sedes })
      .from(bloques)
      .innerJoin(sedes, eq(bloques.sedeId, sedes.id))
      .where(and(eq(bloques.id, id), eq(bloques.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByIdActivo(id: number) {
    const rows = await db
      .select()
      .from(bloques)
      .where(and(eq(bloques.id, id), eq(bloques.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByNombreSedeActivo(nombre: string, sedeId: number) {
    const rows = await db
      .select()
      .from(bloques)
      .where(
        and(eq(bloques.nombre, nombre), eq(bloques.sedeId, sedeId), eq(bloques.activo, true)),
      )
      .limit(1);
    return rows[0] ?? null;
  },

  async existsByNombreSedeActivo(nombre: string, sedeId: number): Promise<boolean> {
    const rows = await db
      .select({ id: bloques.id })
      .from(bloques)
      .where(
        and(eq(bloques.nombre, nombre), eq(bloques.sedeId, sedeId), eq(bloques.activo, true)),
      )
      .limit(1);
    return rows.length > 0;
  },

  async create(values: typeof bloques.$inferInsert) {
    const [row] = await db.insert(bloques).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof bloques.$inferInsert>) {
    const [row] = await db.update(bloques).set(values).where(eq(bloques.id, id)).returning();
    return row;
  },
};

export const recursoFisicoRepository = {
  findAllActivoConBloque() {
    return db
      .select({ recurso: recursosFisicos, bloque: bloques })
      .from(recursosFisicos)
      .innerJoin(bloques, eq(recursosFisicos.bloqueId, bloques.id))
      .where(eq(recursosFisicos.activo, true));
  },

  async findByIdActivoConBloque(id: number) {
    const rows = await db
      .select({ recurso: recursosFisicos, bloque: bloques })
      .from(recursosFisicos)
      .innerJoin(bloques, eq(recursosFisicos.bloqueId, bloques.id))
      .where(and(eq(recursosFisicos.id, id), eq(recursosFisicos.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByIdActivo(id: number) {
    const rows = await db
      .select()
      .from(recursosFisicos)
      .where(and(eq(recursosFisicos.id, id), eq(recursosFisicos.activo, true)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findByNombreBloqueActivo(nombre: string, bloqueId: number) {
    const rows = await db
      .select()
      .from(recursosFisicos)
      .where(
        and(
          eq(recursosFisicos.nombre, nombre),
          eq(recursosFisicos.bloqueId, bloqueId),
          eq(recursosFisicos.activo, true),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  },

  async existsByNombreBloqueActivo(nombre: string, bloqueId: number): Promise<boolean> {
    const rows = await db
      .select({ id: recursosFisicos.id })
      .from(recursosFisicos)
      .where(
        and(
          eq(recursosFisicos.nombre, nombre),
          eq(recursosFisicos.bloqueId, bloqueId),
          eq(recursosFisicos.activo, true),
        ),
      )
      .limit(1);
    return rows.length > 0;
  },

  async create(values: typeof recursosFisicos.$inferInsert) {
    const [row] = await db.insert(recursosFisicos).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof recursosFisicos.$inferInsert>) {
    const [row] = await db
      .update(recursosFisicos)
      .set(values)
      .where(eq(recursosFisicos.id, id))
      .returning();
    return row;
  },
};
