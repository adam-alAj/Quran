import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { PublicRoute } from "./route-permissions.js";
import {
  EmailDto,
  LoginDto,
  RecoveryConfirmDto,
  RefreshDto,
  RegisterDto,
  TokenDto,
} from "./auth.dto.js";
import { AuthService } from "./auth.service.js";

@Controller("auth")
@PublicRoute()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @HttpCode(202)
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post("verification/request")
  @HttpCode(202)
  requestVerification(@Body() body: EmailDto) {
    return this.auth.requestVerification(body.email);
  }

  @Get("verify-email")
  async verifyEmail(@Query() query: TokenDto, @Res() response: Response) {
    await this.auth.verifyEmail(query.token);
    response.type("html").send(
      "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><title>Email verified</title><body><h1>Email verified</h1><p>You can now sign in to the QRL app.</p></body></html>",
    );
  }

  @Post("login")
  login(@Body() body: LoginDto) {
    return this.auth.login(body.email, body.password);
  }

  @Post("refresh")
  refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.token);
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Body() body: RefreshDto): Promise<void> {
    await this.auth.logout(body.token);
  }

  @Post("recovery/request")
  @HttpCode(202)
  requestRecovery(@Body() body: EmailDto) {
    return this.auth.requestRecovery(body.email);
  }

  @Get("recovery")
  recoveryPage(@Query() query: TokenDto, @Res() response: Response) {
    const safeToken = query.token.replace(/[^A-Za-z0-9_-]/g, "");
    if (safeToken !== query.token) {
      response.status(400).type("text").send("Invalid recovery link.");
      return;
    }
    response.type("html").send(
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Reset password</title><body><h1>Reset password</h1><form method="post" action="/api/v1/auth/recovery/confirm"><input type="hidden" name="token" value="${safeToken}"><label>New password <input name="password" type="password" minlength="8" autocomplete="new-password" required></label><button type="submit">Reset password</button></form></body></html>`,
    );
  }

  @Post("recovery/confirm")
  @HttpCode(200)
  async confirmRecovery(@Body() body: RecoveryConfirmDto) {
    await this.auth.confirmRecovery(body.token, body.password);
    return { message: "Password reset complete. You can sign in." };
  }
}
