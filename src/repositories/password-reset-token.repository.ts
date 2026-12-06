import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { passwordResetTokens } from '../db/schema.js';

export const passwordResetTokenRepository = {
  async findByToken(token: string) {
    const rows = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);
    return rows[0] ?? null;
  },

  async deleteByUsuario(usuarioId: number) {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.usuarioId, usuarioId));
  },

  async create(values: typeof passwordResetTokens.$inferInsert) {
    const [row] = await db.insert(passwordResetTokens).values(values).returning();
    return row;
  },

  async update(id: number, values: Partial<typeof passwordResetTokens.$inferInsert>) {
    const [row] = await db
      .update(passwordResetTokens)
      .set(values)
      .where(eq(passwordResetTokens.id, id))
      .returning();
    return row;
  },
};
