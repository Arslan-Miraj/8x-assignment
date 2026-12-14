import { Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';

export type OutboundMail = {
  to: string;
  subject: string;
  text: string;
};

/** SMTP settings are read when the process starts. Restart the API after changing .env. */
@Injectable()
export class SmtpMailer {
  configured() {
    return Boolean(
      process.env.SMTP_HOST &&
        process.env.MAIL_FROM &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS,
    );
  }

  async send(message: OutboundMail) {
    const host = process.env.SMTP_HOST;
    const from = process.env.MAIL_FROM;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!host || !from || !user || !pass) {
      throw new Error('Email delivery is not configured.');
    }
    const port = Number(process.env.SMTP_PORT ?? 587);
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass } : undefined,
    });
    await transport.sendMail({
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  }
}
