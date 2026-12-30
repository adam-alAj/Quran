import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { randomUUID } from "node:crypto";
import { DatabaseModule } from "./database/database.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { AuthGuard } from "./auth/auth.guard.js";
import { AuditModule } from "./audit/audit.module.js";
import { UsersModule } from "./users/users.module.js";
import { RateLimitGuard } from "./security/rate-limit.guard.js";
import { StorageModule } from "./storage/storage.module.js";
import { MailerModule } from "./mailer/mailer.module.js";
import { HealthModule } from "./health/health.module.js";
import { AdminModule } from "./admin/admin.module.js";
import { ContentModule } from "./content/content.module.js";
import { PublicationModule } from "./publication/publication.module.js";
import { CatalogModule } from "./catalog/catalog.module.js";
import { validateEnvironment } from "./config/environment.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    LoggerModule.forRoot({
      pinoHttp: {
        genReqId: (request, response) => {
          const incoming = request.headers["x-request-id"];
          const requestId =
            typeof incoming === "string" &&
            /^[A-Za-z0-9._:-]{1,128}$/.test(incoming)
              ? incoming
              : randomUUID();
          response.setHeader("x-request-id", requestId);
          return requestId;
        },
        redact: ["req.headers.authorization", "req.headers.cookie"],
        serializers: {
          req: (request) => ({
            method: request.method,
            // Query parameters may contain one-time auth tokens. Keep them out of logs.
            url: request.path,
            id: request.id,
          }),
        },
      },
    }),
    DatabaseModule,
    AuthModule,
    AuditModule,
    UsersModule,
    StorageModule,
    MailerModule,
    HealthModule,
    AdminModule,
    ContentModule,
    PublicationModule,
    CatalogModule,
  ],
  providers: [
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
})
export class AppModule {}
