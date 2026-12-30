import "reflect-metadata";
import { readFile } from "node:fs/promises";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module.js";
import { DatabaseService } from "../database/database.service.js";
import { QuranSourceImportService } from "../content/quran-source-import.service.js";
import type { QuranSourceManifestDto } from "../content/content.dto.js";

async function main(): Promise<void> {
  const manifestPath = process.argv[2];
  const actorId = process.env.QRL_IMPORT_ACTOR_ID;
  if (!manifestPath || !actorId) {
    throw new Error(
      "Usage: quran:import <manifest.json> with QRL_IMPORT_ACTOR_ID set to an existing ADMIN UUID.",
    );
  }
  const manifest = JSON.parse(
    await readFile(manifestPath, "utf8"),
  ) as QuranSourceManifestDto;
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const database = app.get(DatabaseService);
    const actor = await database.client.user.findUnique({
      where: { id: actorId },
      include: { roles: true },
    });
    if (!actor || !actor.roles.some((role) => role.role === "ADMIN")) {
      throw new Error("QRL_IMPORT_ACTOR_ID must identify an existing ADMIN.");
    }
    const result = await app.get(QuranSourceImportService).import(
      {
        userId: actor.id,
        sessionId: "quran-import-command",
        roles: ["ADMIN"],
      },
      manifest,
    );
    process.stdout.write(
      `Source import ${result.idempotent ? "already present" : "completed"}: ${result.verseCount} verses, checksum ${result.checksum}.\n`,
    );
  } finally {
    await app.close();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Qur’anic source import failed."}\n`,
  );
  process.exitCode = 1;
});
