export const MAILER = Symbol("MAILER");

export type OutgoingMail = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export interface Mailer {
  send(message: OutgoingMail): Promise<void>;
}
