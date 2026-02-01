import Bull from 'bull';
import { config } from '../config';
import { emailService } from './email.service';
import prisma from '../db/client';
import { CampaignStatus, CampaignProspectStatus, EmailStatus } from '@prisma/client';

export interface EmailJob {
  emailLogId: string;
}

export interface CampaignJob {
  campaignId: string;
}

export class QueueService {
  private emailQueue: Bull.Queue<EmailJob>;
  private campaignQueue: Bull.Queue<CampaignJob>;

  constructor() {
    // Initialize email queue
    this.emailQueue = new Bull<EmailJob>('email-sending', {
      redis: {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
      },
    });

    // Initialize campaign queue
    this.campaignQueue = new Bull<CampaignJob>('campaign-processing', {
      redis: {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
      },
    });

    this.setupEmailQueueProcessor();
    this.setupCampaignQueueProcessor();
    this.setupEventListeners();
  }

  private setupEmailQueueProcessor() {
    this.emailQueue.process(config.emailLimits.concurrent, async (job) => {
      const { emailLogId } = job.data;

      try {
        // Check rate limits before sending
        const dailyLimit = await emailService.checkDailyLimit();
        const hourlyLimit = await emailService.checkHourlyLimit();

        if (!dailyLimit.canSend) {
          throw new Error(`Daily limit reached (${dailyLimit.sent}/${dailyLimit.limit})`);
        }

        if (!hourlyLimit.canSend) {
          throw new Error(`Hourly limit reached (${hourlyLimit.sent}/${hourlyLimit.limit})`);
        }

        await emailService.sendEmail(emailLogId);
        return { success: true };
      } catch (error) {
        console.error(`Failed to send email ${emailLogId}:`, error);
        throw error;
      }
    });
  }

  private setupCampaignQueueProcessor() {
    this.campaignQueue.process(async (job) => {
      const { campaignId } = job.data;

      try {
        const campaign = await prisma.campaign.findUnique({
          where: { id: campaignId },
        });

        if (!campaign || campaign.status !== CampaignStatus.ACTIVE) {
          console.log(`Campaign ${campaignId} is not active, skipping`);
          return { success: false, reason: 'Campaign not active' };
        }

        // Check daily limit
        const dailyLimit = await emailService.checkDailyLimit();
        if (!dailyLimit.canSend) {
          console.log(`Daily limit reached, skipping campaign ${campaignId}`);
          return { success: false, reason: 'Daily limit reached' };
        }

        // Get pending prospects for this campaign (up to campaign's daily limit)
        const remainingQuota = Math.min(
          config.emailLimits.daily - dailyLimit.sent,
          campaign.dailyLimit
        );

        const pendingProspects = await prisma.campaignProspect.findMany({
          where: {
            campaignId,
            status: CampaignProspectStatus.PENDING,
          },
          include: {
            prospect: true,
          },
          take: remainingQuota,
        });

        if (pendingProspects.length === 0) {
          // No more prospects, mark campaign as completed
          await prisma.campaign.update({
            where: { id: campaignId },
            data: {
              status: CampaignStatus.COMPLETED,
              endDate: new Date(),
            },
          });
          return { success: true, reason: 'Campaign completed' };
        }

        // Create email logs and queue emails
        let queued = 0;
        for (const cp of pendingProspects) {
          // Skip unsubscribed prospects
          if (cp.prospect.unsubscribed) {
            await prisma.campaignProspect.update({
              where: { id: cp.id },
              data: { status: CampaignProspectStatus.SKIPPED },
            });
            continue;
          }

          // Create email log
          const emailLog = await prisma.emailLog.create({
            data: {
              campaignId,
              prospectId: cp.prospectId,
              subject: campaign.subject,
              bodyHtml: campaign.bodyHtml,
              bodyText: campaign.bodyText,
              status: EmailStatus.QUEUED,
            },
          });

          // Queue email for sending
          await this.queueEmail(emailLog.id);

          // Update campaign prospect status
          await prisma.campaignProspect.update({
            where: { id: cp.id },
            data: { status: CampaignProspectStatus.SCHEDULED },
          });

          queued++;
        }

        console.log(`Queued ${queued} emails for campaign ${campaignId}`);
        return { success: true, queued };
      } catch (error) {
        console.error(`Failed to process campaign ${campaignId}:`, error);
        throw error;
      }
    });
  }

  private setupEventListeners() {
    this.emailQueue.on('completed', async (job, result) => {
      console.log(`Email job ${job.id} completed:`, result);

      // Update campaign prospect status
      const emailLog = await prisma.emailLog.findUnique({
        where: { id: job.data.emailLogId },
        include: { campaign: true },
      });

      if (emailLog) {
        await prisma.campaignProspect.updateMany({
          where: {
            campaignId: emailLog.campaignId,
            prospectId: emailLog.prospectId,
          },
          data: { status: CampaignProspectStatus.SENT },
        });
      }
    });

    this.emailQueue.on('failed', async (job, err) => {
      console.error(`Email job ${job.id} failed:`, err.message);

      // Update campaign prospect status
      const emailLog = await prisma.emailLog.findUnique({
        where: { id: job.data.emailLogId },
        include: { campaign: true },
      });

      if (emailLog) {
        await prisma.campaignProspect.updateMany({
          where: {
            campaignId: emailLog.campaignId,
            prospectId: emailLog.prospectId,
          },
          data: { status: CampaignProspectStatus.FAILED },
        });
      }
    });

    this.campaignQueue.on('completed', (job, result) => {
      console.log(`Campaign job ${job.id} completed:`, result);
    });

    this.campaignQueue.on('failed', (job, err) => {
      console.error(`Campaign job ${job.id} failed:`, err.message);
    });
  }

  async queueEmail(emailLogId: string, delay = 0): Promise<Bull.Job<EmailJob>> {
    return await this.emailQueue.add(
      { emailLogId },
      {
        delay,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 60000, // 1 minute
        },
        removeOnComplete: true,
        removeOnFail: false,
      }
    );
  }

  async queueCampaign(campaignId: string): Promise<Bull.Job<CampaignJob>> {
    return await this.campaignQueue.add(
      { campaignId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 300000, // 5 minutes
        },
        removeOnComplete: true,
        removeOnFail: false,
      }
    );
  }

  async getEmailQueueStats() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.emailQueue.getWaitingCount(),
      this.emailQueue.getActiveCount(),
      this.emailQueue.getCompletedCount(),
      this.emailQueue.getFailedCount(),
      this.emailQueue.getDelayedCount(),
    ]);

    return { waiting, active, completed, failed, delayed };
  }

  async getCampaignQueueStats() {
    const [waiting, active, completed, failed] = await Promise.all([
      this.campaignQueue.getWaitingCount(),
      this.campaignQueue.getActiveCount(),
      this.campaignQueue.getCompletedCount(),
      this.campaignQueue.getFailedCount(),
    ]);

    return { waiting, active, completed, failed };
  }

  async clearEmailQueue(): Promise<void> {
    await this.emailQueue.empty();
  }

  async clearCampaignQueue(): Promise<void> {
    await this.campaignQueue.empty();
  }
}

export const queueService = new QueueService();
