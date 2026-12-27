import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { RoleAssignmentService } from "./role-assignment.service.js";

@Module({
  imports: [AuditModule],
  providers: [RoleAssignmentService],
  exports: [RoleAssignmentService],
})
export class UsersModule {}
