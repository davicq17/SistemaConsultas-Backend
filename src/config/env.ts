function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`Falta la variable de entorno ${name}. Revisa tu archivo .env`);
  }
  return value;
}

const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error('PORT debe ser un numero entero entre 1 y 65535.');
}

const jwtExpirationMinutes = Number(process.env.JWT_EXPIRATION_MINUTES ?? 30);
if (!Number.isFinite(jwtExpirationMinutes) || jwtExpirationMinutes <= 0) {
  throw new Error('JWT_EXPIRATION_MINUTES debe ser un numero mayor que 0.');
}

const isDevelopment = process.env.NODE_ENV === 'development';
const jwtSecretFromEnv = process.env.JWT_SECRET;
const jwtSecret =
  jwtSecretFromEnv && jwtSecretFromEnv.trim().length > 0
    ? jwtSecretFromEnv.trim()
    : isDevelopment
      ? 'dev_only_insecure_jwt_secret_0123456789abcdef'
      : undefined;
if (!jwtSecret || new TextEncoder().encode(jwtSecret).length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 bytes (256 bits) para firmar con HS256.');
}

export const env = {
  PORT: port,
  DATABASE_URL: required('DATABASE_URL'),
  JWT_SECRET: jwtSecret,
  JWT_EXPIRATION_MINUTES: jwtExpirationMinutes,
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? '*',
  PG_POOL_MAX: Number(process.env.PG_POOL_MAX ?? 5),
};
