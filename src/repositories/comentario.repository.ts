import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { comentarios, solicitudesConsultas, usuarios } from '../db/schema.js';

function baseQuery() {
  return db
    .select({
      comentario: comentarios,
      autor: usuarios,
      solicitud: solicitudesConsultas,
    })
    .from(comentarios)
    .innerJoin(usuarios, eq(comentarios.autorId, usuarios.id))
    .innerJoin(solicitudesConsultas, eq(comentarios.solicitudId, solicitudesConsultas.id));
}

export const comentarioRepository = {
  async findById(id: number) {
    const rows = await baseQuery().where(eq(comentarios.id, id)).limit(1);
    return rows[0] ?? null;
  },

  findAllBySolicitudOrderByFechaCreacionAsc(solicitudId: number) {
    return baseQuery()
      .where(eq(comentarios.solicitudId, solicitudId))
      .orderBy(asc(comentarios.fechaCreacion));
  },

  async create(values: typeof comentarios.$inferInsert) {
    const [row] = await db.insert(comentarios).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof comentarios.$inferInsert>) {
    const [row] = await db
      .update(comentarios)
      .set(values)
      .where(eq(comentarios.id, id))
      .returning();
    return row;
  },
};
