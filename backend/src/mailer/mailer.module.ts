import { Module } from "@nestjs/common";
import { LocalSmtpMailerAdapter } from "./local-smtp-mailer.adapter.js";
import { MAILER } from "./mailer.port.js";

@Module({
  providers: [
    LocalSmtpMailerAdapter,
    { provide: MAILER, useExisting: LocalSmtpMailerAdapter },
  ],
  exports: [MAILER],
})
export class MailerModule {}
