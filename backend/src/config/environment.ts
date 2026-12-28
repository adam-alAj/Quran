import Joi from "joi";

const schema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  PORT: Joi.number().port().default(3000),
  LOG_LEVEL: Joi.string()
    .valid("fatal", "error", "warn", "info", "debug", "trace")
    .default("info"),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgres", "postgresql"] })
    .required(),
  AUTH_ACCESS_TOKEN_SECRET: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "test",
      then: Joi.string().default("test-only-access-secret-32-bytes-minimum"),
      otherwise: Joi.required(),
    }),
  AUTH_REFRESH_TOKEN_PEPPER: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "test",
      then: Joi.string().default("test-only-refresh-pepper-32-bytes-minimum"),
      otherwise: Joi.required(),
    }),
  AUTH_ISSUER: Joi.string().min(1).default("qrl-api"),
  AUTH_AUDIENCE: Joi.string().min(1).default("qrl-clients"),
  AUTH_PUBLIC_BASE_URL: Joi.string().when("NODE_ENV", {
    is: "production",
    then: Joi.string()
      .uri({ scheme: ["https"] })
      .required(),
    otherwise: Joi.string()
      .uri({ scheme: ["http", "https"] })
      .default("http://localhost:3000"),
  }),
  AUTH_ACCESS_TOKEN_TTL_SECONDS: Joi.number()
    .integer()
    .min(1)
    .max(3600)
    .default(900),
  AUTH_REFRESH_TOKEN_TTL_SECONDS: Joi.number()
    .integer()
    .min(60)
    .when("NODE_ENV", {
      is: "test",
      then: Joi.number().default(2_592_000),
      otherwise: Joi.required(),
    }),
  CORS_ORIGINS: Joi.string()
    .default("http://localhost:5173")
    .when("NODE_ENV", { is: "production", then: Joi.required() }),
  RATE_LIMIT_WINDOW_MS: Joi.number()
    .integer()
    .min(1000)
    .max(86_400_000)
    .default(60_000),
  RATE_LIMIT_MAX_REQUESTS: Joi.number()
    .integer()
    .min(1)
    .max(100_000)
    .default(120),
  MINIO_ENDPOINT: Joi.string()
    .uri({ scheme: ["http", "https"] })
    .default("http://localhost:9000"),
  MINIO_ACCESS_KEY: Joi.string().min(1).default("qrl-local-only"),
  MINIO_SECRET_KEY: Joi.string()
    .min(1)
    .default("replace-this-local-only-value"),
  MINIO_BUCKET: Joi.string()
    .pattern(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/)
    .default("qrl-media"),
  MINIO_REGION: Joi.string().min(1).default("us-east-1"),
  MAILPIT_SMTP_HOST: Joi.string().min(1).default("localhost"),
  MAILPIT_SMTP_PORT: Joi.number().integer().port().default(1025),
  MAIL_FROM: Joi.string().email().default("no-reply@qrl.local"),
}).unknown(true);

export function validateEnvironment(
  input: Record<string, unknown>,
): Record<string, unknown> {
  const { error, value } = schema.validate(input, {
    abortEarly: false,
    convert: true,
  });
  if (error) {
    throw new Error(
      `Invalid environment configuration: ${error.details.map((item) => item.message).join("; ")}`,
    );
  }
  return value as Record<string, unknown>;
}
