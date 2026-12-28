import {
  BadRequestException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes } from "node:crypto";
import { DatabaseService } from "../database/database.service.js";
import { MAILER, type Mailer } from "../mailer/mailer.port.js";
import { PasswordHashService } from "./password-hash.service.js";
import {
  SessionTokenService,
  type TokenPair,
} from "./session-token.service.js";

const PASSWORD_POLICY =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RECOVERY_TTL_MS = 30 * 60 * 1000;
const GENERIC_RECOVERY_MESSAGE =
  "If an eligible account exists, recovery instructions will be sent to its email address.";

export type AuthTokenResponse = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
};

@Injectable()
export class AuthService {
  private readonly pepper: string;
  private readonly publicBaseUrl: string;

  constructor(
    private readonly database: DatabaseService,
    private readonly passwords: PasswordHashService,
    private readonly sessions: SessionTokenService,
    @Inject(MAILER) private readonly mailer: Mailer,
    config: ConfigService,
  ) {
    this.pepper = config.getOrThrow<string>("AUTH_REFRESH_TOKEN_PEPPER");
    this.publicBaseUrl = config
      .getOrThrow<string>("AUTH_PUBLIC_BASE_URL")
      .replace(/\/$/, "");
  }

  async register(input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ message: string }> {
    if (input.password !== input.confirmPassword) {
      throw new BadRequestException({ code: "PASSWORD_CONFIRMATION_MISMATCH" });
    }
    this.assertPassword(input.password);
    const email = this.normalizeEmail(input.email);
    const displayName = input.fullName.trim();
    if (!displayName) throw new BadRequestException({ code: "INVALID_NAME" });

    const passwordHash = await this.passwords.hash(input.password);
    const rawToken = randomBytes(32).toString("base64url");
    let registration: { email: string; token?: string } | undefined;
    try {
      registration = await this.database.client.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({ where: { email } });
        if (existing) return { email: existing.email };
        const user = await tx.user.create({
          data: {
            email,
            passwordHash,
            profile: { create: { displayName } },
            roles: { create: { role: "LEARNER" } },
          },
          select: { id: true, email: true },
        });
        await tx.emailVerificationToken.create({
          data: {
            userId: user.id,
            tokenHash: this.hashToken(rawToken),
            expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
          },
        });
        return { email: user.email, token: rawToken };
      });
    } catch (error) {
      if (!this.isUniqueConflict(error)) throw error;
      registration = { email };
    }

    if (registration?.token) {
      await this.sendVerification(registration.email, registration.token).catch(
        () => undefined,
      );
    } else if (registration) {
      await this.sendRegistrationNotice(registration.email).catch(
        () => undefined,
      );
    }
    return {
      message:
        "If this address can be registered, verification instructions will be sent by email.",
    };
  }

  async verifyEmail(token: string): Promise<void> {
    const tokenHash = this.hashToken(token);
    const now = new Date();
    await this.database.client.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "email_verification_tokens" WHERE "token_hash" = ${tokenHash} FOR UPDATE`;
      const verification = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
      });
      if (
        !verification ||
        verification.usedAt ||
        verification.expiresAt <= now
      ) {
        throw new UnauthorizedException({ code: "INVALID_VERIFICATION_TOKEN" });
      }
      await tx.user.update({
        where: { id: verification.userId },
        data: { emailVerifiedAt: now },
      });
      await tx.emailVerificationToken.update({
        where: { id: verification.id },
        data: { usedAt: now },
      });
      await tx.emailVerificationToken.updateMany({
        where: {
          userId: verification.userId,
          id: { not: verification.id },
          usedAt: null,
        },
        data: { usedAt: now },
      });
    });
  }

  async requestVerification(emailInput: string): Promise<{ message: string }> {
    const email = this.normalizeEmail(emailInput);
    const user = await this.database.client.user.findUnique({
      where: { email },
    });
    if (user && !user.emailVerifiedAt) {
      const rawToken = randomBytes(32).toString("base64url");
      await this.database.client.$transaction(async (tx) => {
        await tx.emailVerificationToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.emailVerificationToken.create({
          data: {
            userId: user.id,
            tokenHash: this.hashToken(rawToken),
            expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
          },
        });
      });
      await this.sendVerification(user.email, rawToken).catch(() => undefined);
    }
    return {
      message:
        "If an eligible account exists, verification instructions will be sent to its email address.",
    };
  }

  async login(
    emailInput: string,
    password: string,
  ): Promise<AuthTokenResponse> {
    const user = await this.database.client.user.findUnique({
      where: { email: this.normalizeEmail(emailInput) },
      include: { roles: true },
    });
    if (!user) {
      await this.passwords.hash(password);
      throw new UnauthorizedException({ code: "INVALID_CREDENTIALS" });
    }
    const valid = await this.passwords.verify(user.passwordHash, password);
    if (!valid || user.status !== "ACTIVE" || user.roles.length === 0) {
      throw new UnauthorizedException({ code: "INVALID_CREDENTIALS" });
    }
    if (
      !user.emailVerifiedAt &&
      !user.roles.some(({ role }) => role === "ADMIN")
    ) {
      throw new UnauthorizedException({ code: "INVALID_CREDENTIALS" });
    }
    return this.toResponse(await this.sessions.createSession(user.id));
  }

  async refresh(refreshToken: string): Promise<AuthTokenResponse> {
    return this.toResponse(await this.sessions.rotate(refreshToken));
  }

  async logout(refreshToken: string): Promise<void> {
    await this.sessions.revokeByRefreshToken(refreshToken);
  }

  async requestRecovery(emailInput: string): Promise<{ message: string }> {
    const email = this.normalizeEmail(emailInput);
    const user = await this.database.client.user.findUnique({
      where: { email },
    });
    if (user?.status === "ACTIVE" && user.emailVerifiedAt) {
      const rawToken = randomBytes(32).toString("base64url");
      await this.database.client.$transaction(async (tx) => {
        await tx.recoveryToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.recoveryToken.create({
          data: {
            userId: user.id,
            tokenHash: this.hashToken(rawToken),
            expiresAt: new Date(Date.now() + RECOVERY_TTL_MS),
          },
        });
      });
      await this.sendRecovery(user.email, rawToken).catch(() => undefined);
    }
    return { message: GENERIC_RECOVERY_MESSAGE };
  }

  async confirmRecovery(token: string, password: string): Promise<void> {
    this.assertPassword(password);
    const passwordHash = await this.passwords.hash(password);
    const tokenHash = this.hashToken(token);
    const now = new Date();
    await this.database.client.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "recovery_tokens" WHERE "token_hash" = ${tokenHash} FOR UPDATE`;
      const recovery = await tx.recoveryToken.findUnique({
        where: { tokenHash },
      });
      if (!recovery || recovery.usedAt || recovery.expiresAt <= now) {
        throw new UnauthorizedException({ code: "INVALID_RECOVERY_TOKEN" });
      }
      await tx.user.update({
        where: { id: recovery.userId },
        data: { passwordHash },
      });
      await tx.recoveryToken.update({
        where: { id: recovery.id },
        data: { usedAt: now },
      });
      await tx.recoveryToken.updateMany({
        where: {
          userId: recovery.userId,
          id: { not: recovery.id },
          usedAt: null,
        },
        data: { usedAt: now },
      });
      await tx.session.updateMany({
        where: { userId: recovery.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
  }

  private async sendVerification(email: string, token: string): Promise<void> {
    const link = `${this.publicBaseUrl}/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`;
    await this.mailer.send({
      to: email,
      subject: "تأكيد حساب منصة تعلّم التلاوة",
      text: `افتح الرابط التالي لتأكيد بريدك الإلكتروني: ${link}`,
    });
  }

  private async sendRegistrationNotice(email: string): Promise<void> {
    await this.mailer.send({
      to: email,
      subject: "طلب إنشاء حساب في منصة تعلّم التلاوة",
      text: "وصلنا طلب لإنشاء حساب بهذا البريد الإلكتروني. إذا كان لديك حساب بالفعل، يمكنك تسجيل الدخول إلى التطبيق.",
    });
  }

  private async sendRecovery(email: string, token: string): Promise<void> {
    const link = `${this.publicBaseUrl}/api/v1/auth/recovery?token=${encodeURIComponent(token)}`;
    await this.mailer.send({
      to: email,
      subject: "استعادة حساب منصة تعلّم التلاوة",
      text: `افتح الرابط خلال 30 دقيقة لإعادة تعيين كلمة المرور: ${link}`,
    });
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private hashToken(token: string): string {
    return createHmac("sha256", this.pepper).update(token).digest("hex");
  }

  private assertPassword(password: string): void {
    if (!PASSWORD_POLICY.test(password)) {
      throw new BadRequestException({ code: "PASSWORD_POLICY_VIOLATION" });
    }
  }

  private toResponse(tokens: TokenPair): AuthTokenResponse {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresAt: tokens.accessExpiresAt.toISOString(),
      refreshExpiresAt: tokens.refreshExpiresAt.toISOString(),
    };
  }

  private isUniqueConflict(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    );
  }
}
