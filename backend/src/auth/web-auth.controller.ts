import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  Body,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import { AuthService } from "./auth.service.js";
import { SessionTokenService } from "./session-token.service.js";
import { LoginDto } from "./auth.dto.js";
import { PublicRoute } from "./route-permissions.js";

const REFRESH_COOKIE = "qrl_admin_refresh";
const CSRF_COOKIE = "qrl_admin_csrf";
const COOKIE_PATH = "/api/v1/auth/web";

@Controller("auth/web")
@PublicRoute()
@ApiTags("web authentication")
export class WebAuthController {
  private readonly secureCookies: boolean;
  private readonly csrfPepper: string;

  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionTokenService,
    config: ConfigService,
  ) {
    this.secureCookies = config.get<string>("NODE_ENV") === "production";
    this.csrfPepper = config.getOrThrow<string>("AUTH_REFRESH_TOKEN_PEPPER");
  }

  @Get("csrf")
  @ApiOperation({ summary: "Obtain the web-session CSRF token" })
  @ApiOkResponse({ description: "CSRF token for web auth requests" })
  csrf(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const existingToken = this.readCookie(request, CSRF_COOKIE);
    const csrfToken =
      existingToken && this.isValidCsrfToken(existingToken)
        ? existingToken
        : this.newCsrfToken();
    response.setHeader("Cache-Control", "no-store");
    response.cookie(CSRF_COOKIE, csrfToken, {
      ...this.cookieOptions(),
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    });
    return { csrfToken };
  }

  @Post("login")
  @ApiOperation({ summary: "Sign an administrator into the web interface" })
  @ApiBody({ type: LoginDto })
  @ApiCreatedResponse({
    description: "Admin access token; refresh is cookie-only",
  })
  @ApiUnauthorizedResponse({ description: "Invalid credentials or CSRF token" })
  async login(
    @Body() body: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertCsrf(request);
    const pair = await this.auth.login(body.email, body.password);
    const user = await this.sessions.authenticateAccessToken(pair.accessToken);
    if (!user.roles.includes("ADMIN")) {
      await this.sessions.revoke(user.sessionId, user.userId);
      throw new ForbiddenException();
    }
    this.setRefreshCookie(response, pair.refreshToken, pair.refreshExpiresAt);
    response.setHeader("Cache-Control", "no-store");
    return {
      accessToken: pair.accessToken,
      accessExpiresAt: pair.accessExpiresAt,
      csrfToken: this.readCookie(request, CSRF_COOKIE),
    };
  }

  @Post("refresh")
  @HttpCode(200)
  @ApiOperation({ summary: "Rotate the web refresh cookie" })
  @ApiCreatedResponse({ description: "New admin access token" })
  @ApiUnauthorizedResponse({ description: "Refresh or CSRF token is invalid" })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertCsrf(request);
    const refreshToken = this.readCookie(request, REFRESH_COOKIE);
    if (!refreshToken) throw new UnauthorizedException();
    try {
      const pair = await this.auth.refresh(refreshToken);
      const user = await this.sessions.authenticateAccessToken(
        pair.accessToken,
      );
      if (!user.roles.includes("ADMIN")) {
        await this.sessions.revoke(user.sessionId, user.userId);
        await this.sessions.revokeByRefreshToken(pair.refreshToken);
        this.clearRefreshCookie(response);
        throw new ForbiddenException();
      }
      this.setRefreshCookie(response, pair.refreshToken, pair.refreshExpiresAt);
      response.setHeader("Cache-Control", "no-store");
      return {
        accessToken: pair.accessToken,
        accessExpiresAt: pair.accessExpiresAt,
        csrfToken: this.readCookie(request, CSRF_COOKIE),
      };
    } catch (error) {
      if (!(error instanceof ForbiddenException))
        this.clearRefreshCookie(response);
      throw error;
    }
  }

  @Post("logout")
  @HttpCode(204)
  @ApiOperation({ summary: "End the web administrator session" })
  @ApiNoContentResponse({ description: "Refresh session revoked" })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.assertCsrf(request);
    const refreshToken = this.readCookie(request, REFRESH_COOKIE);
    if (refreshToken) await this.auth.logout(refreshToken);
    this.clearRefreshCookie(response);
    response.clearCookie(CSRF_COOKIE, this.cookieOptions());
    response.setHeader("Cache-Control", "no-store");
  }

  private assertCsrf(request: Request): void {
    const cookieToken = this.readCookie(request, CSRF_COOKIE);
    const headerToken = request.get("x-csrf-token");
    if (!cookieToken || !headerToken || !this.isValidCsrfToken(cookieToken)) {
      throw new ForbiddenException();
    }
    const expected = Buffer.from(cookieToken, "utf8");
    const supplied = Buffer.from(headerToken, "utf8");
    if (
      expected.length !== supplied.length ||
      !timingSafeEqual(expected, supplied)
    ) {
      throw new ForbiddenException();
    }
  }

  private readCookie(request: Request, name: string): string | undefined {
    const prefix = `${name}=`;
    const entry = request.headers.cookie
      ?.split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix));
    if (!entry) return undefined;
    const value = entry.slice(prefix.length);
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  }

  private setRefreshCookie(
    response: Response,
    refreshToken: string,
    expiresAt: string,
  ): void {
    response.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.cookieOptions(),
      httpOnly: true,
      maxAge: Math.max(0, Date.parse(expiresAt) - Date.now()),
    });
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE, {
      ...this.cookieOptions(),
      httpOnly: true,
    });
  }

  private cookieOptions() {
    return {
      path: COOKIE_PATH,
      sameSite: "strict" as const,
      secure: this.secureCookies,
    };
  }

  private newCsrfToken(): string {
    const nonce = randomBytes(32).toString("base64url");
    return `${nonce}.${this.signCsrfNonce(nonce)}`;
  }

  private isValidCsrfToken(token: string): boolean {
    const [nonce, signature, extra] = token.split(".");
    if (!nonce || !signature || extra !== undefined) return false;
    const expected = Buffer.from(this.signCsrfNonce(nonce), "utf8");
    const supplied = Buffer.from(signature, "utf8");
    return (
      expected.length === supplied.length && timingSafeEqual(expected, supplied)
    );
  }

  private signCsrfNonce(nonce: string): string {
    return createHmac("sha256", this.csrfPepper)
      .update(nonce)
      .digest("base64url");
  }
}
