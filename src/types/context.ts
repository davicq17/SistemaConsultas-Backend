import type { usuarios } from '../db/schema.js';

export type Usuario = typeof usuarios.$inferSelect;

export type AppEnv = {
  Variables: {
    user: Usuario;
    correo: string;
  };
};
