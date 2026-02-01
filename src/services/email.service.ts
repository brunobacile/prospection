import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config';
import prisma from '../db/client';
import { EmailStatus } from '@prisma/client';

export class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.auth.user,
        pass: config.smtp.auth.pass,
      },
    });
  }

  async sendEmail(emailLogId: string): Promise<void> {
    const emailLog = await prisma.emailLog.findUnique({
      where: { id: emailLogId },
      include: {
        prospect: true,
        campaign: true,
      },
    });

    if (!emailLog) {
      throw new Error('Email log not found');
    }

    if (emailLog.prospect.unsubscribed) {
      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: {
          status: EmailStatus.FAILED,
          errorMessage: 'Prospect has unsubscribed',
        },
      });
      return;
    }

    try {
      // Update status to sending
      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: { status: EmailStatus.SENDING },
      });

      // Personalize email content
      const personalizedSubject = this.personalizeContent(emailLog.subject, emailLog.prospect);
      const personalizedBodyHtml = this.personalizeContent(emailLog.bodyHtml, emailLog.prospect);
      const personalizedBodyText = emailLog.bodyText
        ? this.personalizeContent(emailLog.bodyText, emailLog.prospect)
        : undefined;

      // Send email
      const info = await this.transporter.sendMail({
        from: `${config.email.fromName} <${config.email.from}>`,
        to: emailLog.prospect.email,
        subject: personalizedSubject,
        html: personalizedBodyHtml,
        text: personalizedBodyText,
      });

      // Update status to sent
      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: {
          status: EmailStatus.SENT,
          sentAt: new Date(),
        },
      });

      console.log(`Email sent to ${emailLog.prospect.email}: ${info.messageId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: {
          status: EmailStatus.FAILED,
          errorMessage,
        },
      });

      console.error(`Failed to send email to ${emailLog.prospect.email}:`, errorMessage);
      throw error;
    }
  }

  private personalizeContent(content: string, prospect: any): string {
    let personalized = content;

    // Replace placeholders with prospect data
    personalized = personalized.replace(/\{\{firstName\}\}/g, prospect.firstName || '');
    personalized = personalized.replace(/\{\{lastName\}\}/g, prospect.lastName || '');
    personalized = personalized.replace(/\{\{email\}\}/g, prospect.email || '');
    personalized = personalized.replace(/\{\{company\}\}/g, prospect.company || '');
    personalized = personalized.replace(/\{\{jobTitle\}\}/g, prospect.jobTitle || '');
    personalized = personalized.replace(/\{\{location\}\}/g, prospect.location || '');
    personalized = personalized.replace(/\{\{companyName\}\}/g, config.company.name);

    return personalized;
  }

  async checkDailyLimit(): Promise<{ canSend: boolean; sent: number; limit: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sentToday = await prisma.emailLog.count({
      where: {
        sentAt: {
          gte: today,
        },
        status: {
          in: [EmailStatus.SENT, EmailStatus.DELIVERED],
        },
      },
    });

    return {
      canSend: sentToday < config.emailLimits.daily,
      sent: sentToday,
      limit: config.emailLimits.daily,
    };
  }

  async checkHourlyLimit(): Promise<{ canSend: boolean; sent: number; limit: number }> {
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);

    const sentLastHour = await prisma.emailLog.count({
      where: {
        sentAt: {
          gte: oneHourAgo,
        },
        status: {
          in: [EmailStatus.SENT, EmailStatus.DELIVERED],
        },
      },
    });

    return {
      canSend: sentLastHour < config.emailLimits.hourly,
      sent: sentLastHour,
      limit: config.emailLimits.hourly,
    };
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('SMTP connection failed:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();
