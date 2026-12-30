import { Module } from "@nestjs/common";
import {
  AuthorizationService,
  OwnershipService,
} from "./authorization.service.js";
import { AuthGuard } from "./auth.guard.js";
import { PasswordHashService } from "./password-hash.service.js";
import { SessionTokenService } from "./session-token.service.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { SessionController } from "./session.controller.js";
import { WebAuthController } from "./web-auth.controller.js";
import { MailerModule } from "../mailer/mailer.module.js";
import { AuditModule } from "../audit/audit.module.js";

@Module({
  imports: [MailerModule, AuditModule],
  controllers: [AuthController, SessionController, WebAuthController],
  providers: [
    AuthService,
    AuthorizationService,
    OwnershipService,
    AuthGuard,
    PasswordHashService,
    SessionTokenService,
  ],
  exports: [
    AuthService,
    AuthorizationService,
    OwnershipService,
    AuthGuard,
    PasswordHashService,
    SessionTokenService,
  ],
})
export class AuthModule {}
