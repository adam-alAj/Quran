import { Module } from "@nestjs/common";
import {
  AuthorizationService,
  OwnershipService,
} from "./authorization.service.js";
import { AuthGuard } from "./auth.guard.js";
import { PasswordHashService } from "./password-hash.service.js";
import { SessionTokenService } from "./session-token.service.js";

@Module({
  providers: [
    AuthorizationService,
    OwnershipService,
    AuthGuard,
    PasswordHashService,
    SessionTokenService,
  ],
  exports: [
    AuthorizationService,
    OwnershipService,
    AuthGuard,
    PasswordHashService,
    SessionTokenService,
  ],
})
export class AuthModule {}
