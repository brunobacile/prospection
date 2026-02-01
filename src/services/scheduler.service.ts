import cron from 'node-cron';
import { queueService } from './queue.service';
import prisma from '../db/client';
import { CampaignStatus } from '@prisma/client';

export class SchedulerService {
  private tasks: cron.ScheduledTask[] = [];

  start() {
    // Process active campaigns every 30 minutes
    const campaignTask = cron.schedule('*/30 * * * *', async () => {
      console.log('Running scheduled campaign processing...');
      await this.processActiveCampaigns();
    });

    this.tasks.push(campaignTask);
    console.log('Scheduler started: Processing campaigns every 30 minutes');
  }

  stop() {
    this.tasks.forEach((task) => task.stop());
    console.log('Scheduler stopped');
  }

  private async processActiveCampaigns() {
    try {
      const activeCampaigns = await prisma.campaign.findMany({
        where: {
          status: CampaignStatus.ACTIVE,
        },
      });

      console.log(`Found ${activeCampaigns.length} active campaigns`);

      for (const campaign of activeCampaigns) {
        // Check if campaign should run (within date range)
        const now = new Date();

        if (campaign.startDate && campaign.startDate > now) {
          console.log(`Campaign ${campaign.id} not started yet`);
          continue;
        }

        if (campaign.endDate && campaign.endDate < now) {
          console.log(`Campaign ${campaign.id} ended, marking as completed`);
          await prisma.campaign.update({
            where: { id: campaign.id },
            data: {
              status: CampaignStatus.COMPLETED,
            },
          });
          continue;
        }

        // Queue campaign for processing
        console.log(`Queuing campaign ${campaign.id} (${campaign.name})`);
        await queueService.queueCampaign(campaign.id);
      }
    } catch (error) {
      console.error('Error processing active campaigns:', error);
    }
  }
}

export const schedulerService = new SchedulerService();
