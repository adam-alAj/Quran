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
import { MailerModule } from "../mailer/mailer.module.js";

@Module({
  imports: [MailerModule],
  controllers: [AuthController, SessionController],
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
