import { desc, eq, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../db/index.js';
import {
  modulos,
  programasAcademicos,
  recursosFisicos,
  solicitudesConsultas,
  usuarios,
} from '../db/schema.js';

const estudiante = alias(usuarios, 'estudiante');
const docente = alias(usuarios, 'docente');
const programaEstudiante = alias(programasAcademicos, 'programa_estudiante');

function baseQuery() {
  return db
    .select({
      solicitud: solicitudesConsultas,
      estudiante,
      docente,
      modulo: modulos,
      recursoFisico: recursosFisicos,
      programa: programaEstudiante,
    })
    .from(solicitudesConsultas)
    .innerJoin(estudiante, eq(solicitudesConsultas.estudianteId, estudiante.id))
    .innerJoin(docente, eq(solicitudesConsultas.docenteId, docente.id))
    .innerJoin(modulos, eq(solicitudesConsultas.moduloId, modulos.id))
    .leftJoin(
      recursosFisicos,
      eq(solicitudesConsultas.recursoFisicoId, recursosFisicos.id),
    )
    .leftJoin(programaEstudiante, eq(estudiante.programaId, programaEstudiante.id));
}

export const solicitudRepository = {
  async findById(id: number) {
    const rows = await baseQuery().where(eq(solicitudesConsultas.id, id)).limit(1);
    return rows[0] ?? null;
  },

  async findByNumeroConsulta(numeroConsulta: string) {
    const rows = await db
      .select()
      .from(solicitudesConsultas)
      .where(eq(solicitudesConsultas.numeroConsulta, numeroConsulta))
      .limit(1);
    return rows[0] ?? null;
  },

  findAll() {
    return baseQuery();
  },

  findAllByEstudianteOrDocente(usuarioId: number) {
    return baseQuery()
      .where(
        or(
          eq(solicitudesConsultas.estudianteId, usuarioId),
          eq(solicitudesConsultas.docenteId, usuarioId),
        ),
      )
      .orderBy(desc(solicitudesConsultas.fechaCreacion));
  },

  async obtenerUltimoIdRegistrado(): Promise<number> {
    const rows = await db
      .select({ max: sql<number>`coalesce(max(${solicitudesConsultas.id}), 0)` })
      .from(solicitudesConsultas);
    return Number(rows[0]?.max ?? 0);
  },

  async create(values: typeof solicitudesConsultas.$inferInsert) {
    const [row] = await db.insert(solicitudesConsultas).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof solicitudesConsultas.$inferInsert>) {
    const [row] = await db
      .update(solicitudesConsultas)
      .set(values)
      .where(eq(solicitudesConsultas.id, id))
      .returning();
    return row;
  },
};
