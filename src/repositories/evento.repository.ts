import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { eventosSolicitud, usuarios } from '../db/schema.js';

function baseQuery() {
  return db
    .select({ evento: eventosSolicitud, usuario: usuarios })
    .from(eventosSolicitud)
    .innerJoin(usuarios, eq(eventosSolicitud.usuarioId, usuarios.id));
}

export const eventoRepository = {
  findAllBySolicitudOrderByFechaEventoDesc(solicitudId: number) {
    return baseQuery()
      .where(eq(eventosSolicitud.solicitudId, solicitudId))
      .orderBy(desc(eventosSolicitud.fechaEvento));
  },

  async create(values: typeof eventosSolicitud.$inferInsert) {
    const [row] = await db.insert(eventosSolicitud).values(values).returning();
    return row;
  },
};
