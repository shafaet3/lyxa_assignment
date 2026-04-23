type Env = Record<string, unknown>;

function requireString(env: Env, key: string): string {
  const value = env[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

function requireNumber(env: Env, key: string, defaultValue: number): number {
  const raw = env[key];
  if (raw === undefined || raw === null || raw === '') {
    return defaultValue;
  }

  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }

  return parsed;
}

export function validateAuthEnv(env: Env): Env {
  return {
    ...env,
    PORT: requireNumber(env, 'PORT', 3001),
    MONGO_URI: requireString(env, 'MONGO_URI'),
    JWT_ACCESS_SECRET: requireString(env, 'JWT_ACCESS_SECRET'),
    JWT_REFRESH_SECRET: requireString(env, 'JWT_REFRESH_SECRET'),
    JWT_ACCESS_EXPIRES_IN: requireString(env, 'JWT_ACCESS_EXPIRES_IN'),
    JWT_REFRESH_EXPIRES_IN: requireString(env, 'JWT_REFRESH_EXPIRES_IN'),
    BCRYPT_SALT_ROUNDS: requireNumber(env, 'BCRYPT_SALT_ROUNDS', 10),
    RABBITMQ_URL: requireString(env, 'RABBITMQ_URL'),
    RABBITMQ_AUTH_QUEUE: requireString(env, 'RABBITMQ_AUTH_QUEUE'),
    RABBITMQ_EVENTS_QUEUE: requireString(env, 'RABBITMQ_EVENTS_QUEUE'),
  };
}
