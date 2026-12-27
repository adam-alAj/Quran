import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { PublicRoute } from "../auth/route-permissions.js";
import { SkipRateLimit } from "../security/rate-limit.guard.js";
import { DatabaseService } from "../database/database.service.js";

@ApiTags("health")
@PublicRoute()
@SkipRateLimit()
@Controller("health")
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get("live")
  @ApiOperation({ summary: "Process liveness" })
  live(): { status: "ok" } {
    return { status: "ok" };
  }

  @Get("ready")
  @ApiOperation({ summary: "Database readiness" })
  async ready(): Promise<{ status: "ready" }> {
    if (!(await this.database.isReady()))
      throw new ServiceUnavailableException();
    return { status: "ready" };
  }
}
