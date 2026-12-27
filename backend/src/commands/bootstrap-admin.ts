import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module.js";
import { PasswordHashService } from "../auth/password-hash.service.js";
import { RoleAssignmentService } from "../users/role-assignment.service.js";

async function bootstrap(): Promise<void> {
  const email = process.env.QRL_BOOTSTRAP_ADMIN_EMAIL;
  const password = process.env.QRL_BOOTSTRAP_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Set QRL_BOOTSTRAP_ADMIN_EMAIL and QRL_BOOTSTRAP_ADMIN_PASSWORD for this command. No default password is provided.",
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const hash = await app.get(PasswordHashService).hash(password);
    const id = await app.get(RoleAssignmentService).bootstrapFirstAdmin({
      email,
      passwordHash: hash,
    });
    process.stdout.write(`First ADMIN created: ${id}\n`);
  } finally {
    await app.close();
  }
}

void bootstrap().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Bootstrap failed."}\n`,
  );
  process.exitCode = 1;
});
