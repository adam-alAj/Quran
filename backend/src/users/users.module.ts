import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { UsersController } from "./users.controller.js";
import {
  LEARNING_PREFERENCE_DEFINITIONS,
  PreferenceRegistry,
  V1_LEARNING_PREFERENCES,
} from "./preference-registry.js";
import { RoleAssignmentService } from "./role-assignment.service.js";
import { UserProfileService } from "./user-profile.service.js";

@Module({
  imports: [AuditModule],
  controllers: [UsersController],
  providers: [
    RoleAssignmentService,
    UserProfileService,
    PreferenceRegistry,
    {
      provide: LEARNING_PREFERENCE_DEFINITIONS,
      useValue: V1_LEARNING_PREFERENCES,
    },
  ],
  exports: [RoleAssignmentService, UserProfileService],
})
export class UsersModule {}
