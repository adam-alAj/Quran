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
import {
  ApiAcceptedResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from "@nestjs/swagger";
import { PublicRoute } from "./route-permissions.js";
import {
  EmailDto,
  LoginDto,
  RecoveryConfirmDto,
  RecoveryFormDto,
  RefreshDto,
  RegisterDto,
  TokenDto,
} from "./auth.dto.js";
import { AuthService } from "./auth.service.js";

@Controller("auth")
@PublicRoute()
@ApiTags("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @HttpCode(202)
  @ApiOperation({ summary: "Register a learner with email and password" })
  @ApiBody({ type: RegisterDto })
  @ApiAcceptedResponse({ description: "Registration instructions response" })
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post("verification/request")
  @HttpCode(202)
  @ApiBody({ type: EmailDto })
  @ApiAcceptedResponse({ description: "Verification request accepted" })
  requestVerification(@Body() body: EmailDto) {
    return this.auth.requestVerification(body.email);
  }

  @Get("verify-email")
  @ApiProduces("text/html")
  @ApiOkResponse({ description: "Email verification result page" })
  async verifyEmail(@Query() query: TokenDto, @Res() response: Response) {
    await this.auth.verifyEmail(query.token);
    response
      .type("html")
      .send(
        '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>تأكيد البريد الإلكتروني</title><body><h1>تم تأكيد البريد الإلكتروني</h1><p>يمكنك الآن تسجيل الدخول إلى التطبيق.</p></body></html>',
      );
  }

  @Post("login")
  @ApiBody({ type: LoginDto })
  @ApiCreatedResponse({ description: "Access and refresh tokens" })
  login(@Body() body: LoginDto) {
    return this.auth.login(body.email, body.password);
  }

  @Post("refresh")
  @ApiBody({ type: RefreshDto })
  @ApiCreatedResponse({ description: "Rotated access and refresh tokens" })
  refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.token);
  }

  @Post("logout")
  @HttpCode(204)
  @ApiBody({ type: RefreshDto })
  @ApiNoContentResponse({ description: "Session revoked" })
  async logout(@Body() body: RefreshDto): Promise<void> {
    await this.auth.logout(body.token);
  }

  @Post("recovery/request")
  @HttpCode(202)
  @ApiBody({ type: EmailDto })
  @ApiAcceptedResponse({ description: "Generic recovery response" })
  requestRecovery(@Body() body: EmailDto) {
    return this.auth.requestRecovery(body.email);
  }

  @Get("recovery")
  @ApiProduces("text/html")
  @ApiOkResponse({ description: "Password reset form" })
  recoveryPage(@Query() query: TokenDto, @Res() response: Response) {
    const safeToken = query.token.replace(/[^A-Za-z0-9_-]/g, "");
    if (safeToken !== query.token) {
      response.status(400).type("text").send("رابط الاستعادة غير صالح.");
      return;
    }
    response
      .type("html")
      .send(
        `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>استعادة الحساب</title><body><h1>إعادة تعيين كلمة المرور</h1><form method="post" action="/api/v1/auth/recovery/confirm-form"><input type="hidden" name="token" value="${safeToken}"><label>كلمة المرور الجديدة <input id="password" name="password" aria-label="كلمة المرور الجديدة" type="password" minlength="8" autocomplete="new-password" required></label><label>تأكيد كلمة المرور <input id="confirm-password" name="confirmPassword" aria-label="تأكيد كلمة المرور" type="password" minlength="8" autocomplete="new-password" required></label><button type="submit">حفظ كلمة المرور</button></form></body></html>`,
      );
  }

  @Post("recovery/confirm-form")
  @HttpCode(200)
  @ApiBody({ type: RecoveryFormDto })
  @ApiProduces("text/html")
  async confirmRecoveryForm(
    @Body() body: RecoveryFormDto,
    @Res() response: Response,
  ) {
    if (body.password !== body.confirmPassword) {
      response
        .status(400)
        .type("html")
        .send(
          `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><body><h1>كلمتا المرور غير متطابقتين</h1><p>ارجع إلى النموذج وأعد إدخال التأكيد.</p><a href="/api/v1/auth/recovery?token=${encodeURIComponent(body.token)}">إعادة المحاولة</a></body></html>`,
        );
      return;
    }
    await this.auth.confirmRecovery(body.token, body.password);
    response
      .type("html")
      .send(
        '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><body><h1>تم تحديث كلمة المرور</h1><p>يمكنك الآن تسجيل الدخول في التطبيق.</p></body></html>',
      );
  }

  @Post("recovery/confirm")
  @HttpCode(200)
  @ApiBody({ type: RecoveryConfirmDto })
  @ApiOkResponse({ description: "Password reset completed" })
  async confirmRecovery(@Body() body: RecoveryConfirmDto) {
    await this.auth.confirmRecovery(body.token, body.password);
    return { message: "تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن." };
  }
}
