import nodemailer, { type Transporter } from "nodemailer";
import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Mailer, OutgoingMail } from "./mailer.port.js";

@Injectable()
export class LocalSmtpMailerAdapter implements Mailer, OnModuleDestroy {
  private readonly transport: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.transport = nodemailer.createTransport({
      host: config.getOrThrow<string>("MAILPIT_SMTP_HOST"),
      port: config.getOrThrow<number>("MAILPIT_SMTP_PORT"),
      secure: false,
      ignoreTLS: true,
    });
    this.from = config.getOrThrow<string>("MAIL_FROM");
  }

  async send(message: OutgoingMail): Promise<void> {
    await this.transport.sendMail({ from: this.from, ...message });
  }

  async onModuleDestroy(): Promise<void> {
    this.transport.close();
  }
}
