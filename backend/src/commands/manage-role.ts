import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { UserRoleName } from "../generated/prisma/client.js";
import { AppModule } from "../app.module.js";
import { RoleAssignmentService } from "../users/role-assignment.service.js";

async function manageRole(): Promise<void> {
  const actorId = process.env.QRL_ROLE_ACTOR_ID;
  const userId = process.env.QRL_ROLE_USER_ID;
  const role = process.env.QRL_ROLE_NAME;
  const operation = process.env.QRL_ROLE_OPERATION;
  if (
    !actorId ||
    !userId ||
    (role !== "ADMIN" && role !== "LEARNER") ||
    (operation !== "assign" && operation !== "remove")
  ) {
    throw new Error(
      "Set QRL_ROLE_ACTOR_ID, QRL_ROLE_USER_ID, QRL_ROLE_NAME (ADMIN or LEARNER), and QRL_ROLE_OPERATION (assign or remove).",
    );
  }
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    await app.get(RoleAssignmentService).assign({
      actorId,
      userId,
      role: role as UserRoleName,
      operation,
    });
    process.stdout.write(`Role ${operation} completed.\n`);
  } finally {
    await app.close();
  }
}

void manageRole().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Role command failed."}\n`,
  );
  process.exitCode = 1;
});
