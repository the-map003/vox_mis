import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export type SendResult =
  | { sent: true }
  | { sent: false; reason: 'NOT_CONFIGURED' | 'SEND_FAILED' };

export class EmailService {
  private transporter: Transporter | null = null;

  isConfigured(): boolean {
    return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
  }

  private getTransporter(): Transporter | null {
    if (!this.isConfigured()) return null;
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER!,
          pass: env.SMTP_PASS!,
        },
      });
    }
    return this.transporter;
  }

  async send(options: { to: string; subject: string; text: string; html?: string }): Promise<SendResult> {
    const transporter = this.getTransporter();
    if (!transporter) {
      logger.warn('Email skipped: SMTP is not configured', { to: options.to, subject: options.subject });
      return { sent: false, reason: 'NOT_CONFIGURED' };
    }

    try {
      await transporter.sendMail({
        from: env.EMAIL_FROM ?? env.SMTP_USER,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html ?? options.text.replace(/\n/g, '<br>'),
      });
      return { sent: true };
    } catch (err) {
      logger.error('Failed to send email', { err, to: options.to, subject: options.subject });
      return { sent: false, reason: 'SEND_FAILED' };
    }
  }

  async sendPasswordReset(to: string, resetLink: string): Promise<SendResult> {
    const choir = 'Vox Amoris';
    return this.send({
      to,
      subject: `${choir} — Reset your password`,
      text: [
        `Hello,`,
        ``,
        `We received a request to reset your password for ${choir} MIS.`,
        ``,
        `Open this link (valid for 1 hour):`,
        resetLink,
        ``,
        `If you did not request this, you can ignore this email.`,
      ].join('\n'),
      html: `
        <p>Hello,</p>
        <p>We received a request to reset your password for <strong>${choir} MIS</strong>.</p>
        <p><a href="${resetLink}">Reset your password</a> (link valid for 1 hour)</p>
        <p>If you did not request this, you can ignore this email.</p>
      `,
    });
  }

  async sendUserInvite(to: string, tempPassword: string, loginUrl: string): Promise<SendResult> {
    const choir = 'Vox Amoris';
    return this.send({
      to,
      subject: `${choir} — Your account has been created`,
      text: [
        `Hello,`,
        ``,
        `An account was created for you on ${choir} MIS.`,
        ``,
        `Sign in: ${loginUrl}`,
        `Email: ${to}`,
        `Temporary password: ${tempPassword}`,
        ``,
        `Please change your password after your first login.`,
      ].join('\n'),
      html: `
        <p>Hello,</p>
        <p>An account was created for you on <strong>${choir} MIS</strong>.</p>
        <p><a href="${loginUrl}">Sign in here</a></p>
        <p><strong>Email:</strong> ${to}<br><strong>Temporary password:</strong> ${tempPassword}</p>
        <p>Please change your password after your first login.</p>
      `,
    });
  }
}

export const emailService = new EmailService();
