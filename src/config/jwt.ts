import { SignJWT, jwtVerify } from 'jose';
import { env } from './env.js';

const secret = new TextEncoder().encode(env.JWT_SECRET);

export async function generarToken(correo: string): Promise<string> {
  const ahora = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(correo)
    .setIssuedAt(ahora)
    .setExpirationTime(ahora + env.JWT_EXPIRATION_MINUTES * 60)
    .sign(secret);
}

export async function verificarToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.sub ?? null;
  } catch {
    return null;
  }
}
