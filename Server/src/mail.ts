import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';

export type InvitationDelivery = 'SENT' | 'FAILED' | 'NOT_CONFIGURED';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null;
  private readonly from: string;
  private readonly fromName: string;

  constructor() {
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT ?? 587);
    const user = process.env.SMTP_USER?.trim();
    const rawPass = process.env.SMTP_PASS?.trim();
    const pass = host === 'smtp.gmail.com' ? rawPass?.replace(/\s/g, '') : rawPass;
    this.from = process.env.SMTP_FROM?.trim() || user || '';
    this.fromName = process.env.SMTP_FROM_NAME?.trim() || 'Researchbag';
    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !pass ||
        user.includes('your_email') || pass.includes('your_app_password')) {
      this.transport = null;
      return;
    }
    this.transport = nodemailer.createTransport({
      host, port, secure: port === 465, requireTLS: port !== 465,
      auth: { user, pass },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
    });
  }

  async verify() {
    if (!this.transport) throw new Error('SMTP is not configured. Set SMTP_USER and SMTP_PASS in Server/.env.');
    await this.transport.verify();
  }

  isConfigured() { return this.transport !== null; }

  async sendInvitation(input: { email: string; title: string; role: string; isAuthor: boolean }): Promise<InvitationDelivery> {
    if (!this.transport) return 'NOT_CONFIGURED';
    let workspaceUrl = '';
    const configuredUrl = process.env.WEB_URL?.trim();
    if (configuredUrl) {
      try {
        const url = new URL('/workspace', configuredUrl);
        if (url.protocol === 'https:' || url.protocol === 'http:') workspaceUrl = url.toString();
      } catch { this.logger.warn('WEB_URL is invalid; invitation email will omit the workspace link.'); }
    }
    const lines = [
      'You have been invited to collaborate on ResearchBag.',
      '',
      `Project: ${input.title}`,
      `Role: ${input.role.toLowerCase()}`,
      `Listed as an author: ${input.isAuthor ? 'yes' : 'no'}`,
      '',
      `Sign in with this exact email address: ${input.email}`,
      workspaceUrl ? `Open BagBox: ${workspaceUrl}` : 'Open your ResearchBag BagBox to see the invitation.',
      '',
      'The invitation is accepted only after you sign in and choose Join team.',
    ];
    try {
      const result = await this.transport.sendMail({
        from: { name: this.fromName, address: this.from },
        to: input.email,
        subject: 'Invitation to collaborate on ResearchBag',
        text: lines.join('\n'),
      });
      return result.accepted?.some(address => address.toLowerCase() === input.email.toLowerCase()) ? 'SENT' : 'FAILED';
    } catch (error) {
      const code = (error as { code?: string }).code ?? 'UNKNOWN';
      this.logger.warn(`Invitation email delivery failed (${code}).`);
      return 'FAILED';
    }
  }
}
