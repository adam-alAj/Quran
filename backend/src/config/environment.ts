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
