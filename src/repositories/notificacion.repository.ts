import { and, count, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../db/index.js';
import { notificaciones, solicitudesConsultas, usuarios } from '../db/schema.js';
import type { TipoNotificacion } from '../types/enums.js';

const remitente = alias(usuarios, 'remitente');
const destinatario = alias(usuarios, 'destinatario');

function baseQuery() {
  return db
    .select({
      notificacion: notificaciones,
      remitente,
      destinatario,
      solicitud: solicitudesConsultas,
    })
    .from(notificaciones)
    .innerJoin(remitente, eq(notificaciones.remitenteId, remitente.id))
    .innerJoin(destinatario, eq(notificaciones.destinatarioId, destinatario.id))
    .innerJoin(
      solicitudesConsultas,
      eq(notificaciones.solicitudConsultaId, solicitudesConsultas.id),
    );
}

export const notificacionRepository = {
  findAllByDestinatarioOrderByFechaCreacionDesc(destinatarioId: number) {
    return baseQuery()
      .where(eq(notificaciones.destinatarioId, destinatarioId))
      .orderBy(desc(notificaciones.fechaCreacion));
  },

  async countByDestinatarioAndLeidaFalse(destinatarioId: number): Promise<number> {
    const rows = await db
      .select({ total: count() })
      .from(notificaciones)
      .where(
        and(
          eq(notificaciones.destinatarioId, destinatarioId),
          eq(notificaciones.leida, false),
        ),
      );
    return Number(rows[0]?.total ?? 0);
  },

  async findById(id: number) {
    const rows = await baseQuery().where(eq(notificaciones.id, id)).limit(1);
    return rows[0] ?? null;
  },

  async create(values: typeof notificaciones.$inferInsert) {
    const [row] = await db.insert(notificaciones).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof notificaciones.$inferInsert>) {
    const [row] = await db
      .update(notificaciones)
      .set(values)
      .where(eq(notificaciones.id, id))
      .returning();
    return row;
  },
};
