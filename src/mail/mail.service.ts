import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    const port = Number(this.config.getOrThrow('SMTP_PORT'));

    this.transporter = nodemailer.createTransport({
      host: this.config.getOrThrow<string>('SMTP_HOST'),
      port,
      secure: port === 465,
      auth: {
        user: this.config.getOrThrow<string>('SMTP_USER'),
        pass: this.config.getOrThrow<string>('SMTP_PASSWORD'),
      },
    });
  }

  // Sends a plain-text transactional email.
  private async send(
    email: string,
    subject: string,
    text: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: this.config.getOrThrow<string>('MAIL_FROM'),
      to: email,
      subject,
      text,
    });
  }

  async sendPasswordReset(email: string, resetUrl: string): Promise<void> {
    await this.send(
      email,
      'Reset your FitTrack Pro password',
      [
        'We received a password reset request.',
        '',
        `Reset your password: ${resetUrl}`,
        '',
        'This link expires in 15 minutes.',
        'If you did not request this, ignore this email.',
      ].join('\n'),
    );
  }

  async sendOAuthVerification(
    email: string,
    verificationUrl: string,
  ): Promise<void> {
    await this.send(
      email,
      'Verify your FitTrack Pro email address',
      [
        'Welcome to FitTrack Pro!',
        '',
        'Please verify your email to complete your registration.',
        '',
        `Verify your email: ${verificationUrl}`,
        '',
        'This link expires in 15 minutes.',
        'If you did not request this, ignore this email.',
      ].join('\n'),
    );
  }
}
