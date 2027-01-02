import { AIRPORT_NAME } from '@hth/contracts';
import { createTransport } from 'nodemailer';
import type { EmailMessage, EmailSender } from './email-sender.js';

const FROM = { name: AIRPORT_NAME, address: 'no-reply@hth.portfoliostore.net' };
const TIMEOUT_MS = 10_000;

export class SmtpEmailSender implements EmailSender {
  private readonly transport;

  constructor(url: string) {
    this.transport = createTransport({
      url,
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send(message: EmailMessage) {
    try {
      await this.transport.sendMail({ from: FROM, ...message });
    } catch (error) {
      throw withoutAddress(error);
    }
  }
}

function withoutAddress(error: unknown) {
  const code = error instanceof Error && 'code' in error ? error.code : 'unknown';
  return new Error(`The mail server did not take the email: ${code}`);
}
