import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { randomUUID } from "node:crypto";
import { DatabaseModule } from "./database/database.module.js";
import { HealthModule } from "./health/health.module.js";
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
            url: request.url,
            id: request.id,
          }),
        },
      },
    }),
    DatabaseModule,
    HealthModule,
  ],
})
export class AppModule {}
