import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { requirePermission, ROUTE_ACTION } from "../auth/route-permissions.js";
import { ListAuditQueryDto } from "./audit.dto.js";
import { AuditService } from "./audit.service.js";

@Controller("admin/audit")
@ApiTags("administration")
@ApiBearerAuth()
export class AdminAuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @requirePermission(ROUTE_ACTION.ADMIN_AUDIT_READ)
  @ApiOperation({ summary: "List append-only audit records" })
  @ApiOkResponse({ description: "Cursor-paginated audit records" })
  list(@Query() query: ListAuditQueryDto) {
    return this.audit.list(query);
  }
}
