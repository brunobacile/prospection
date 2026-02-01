import { Router, Request, Response } from 'express';
import { prospectService } from '../services/prospect.service';
import { queueService } from '../services/queue.service';
import { emailService } from '../services/email.service';
import prisma from '../db/client';

const router = Router();

// Get overall system stats
router.get('/overview', async (req: Request, res: Response) => {
  try {
    const [prospectStats, emailQueueStats, campaignQueueStats, dailyLimit, hourlyLimit] = await Promise.all([
      prospectService.getProspectStats(),
      queueService.getEmailQueueStats(),
      queueService.getCampaignQueueStats(),
      emailService.checkDailyLimit(),
      emailService.checkHourlyLimit(),
    ]);

    res.json({
      prospects: prospectStats,
      queues: {
        email: emailQueueStats,
        campaign: campaignQueueStats,
      },
      limits: {
        daily: dailyLimit,
        hourly: hourlyLimit,
      },
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get stats' });
  }
});

// Get email sending stats
router.get('/emails', async (req: Request, res: Response) => {
  try {
    const { days } = req.query;
    const daysAgo = days ? parseInt(days as string) : 7;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);
    startDate.setHours(0, 0, 0, 0);

    const emailsByDay = await prisma.emailLog.groupBy({
      by: ['sentAt'],
      where: {
        sentAt: {
          gte: startDate,
        },
      },
      _count: true,
    });

    const emailsByStatus = await prisma.emailLog.groupBy({
      by: ['status'],
      where: {
        sentAt: {
          gte: startDate,
        },
      },
      _count: true,
    });

    res.json({
      byDay: emailsByDay,
      byStatus: emailsByStatus.reduce(
        (acc, stat) => {
          acc[stat.status] = stat._count;
          return acc;
        },
        {} as Record<string, number>
      ),
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get email stats' });
  }
});

// Verify SMTP connection
router.get('/smtp/verify', async (req: Request, res: Response) => {
  try {
    const isConnected = await emailService.verifyConnection();
    res.json({
      connected: isConnected,
      message: isConnected ? 'SMTP connection verified' : 'SMTP connection failed',
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to verify SMTP' });
  }
});

export default router;
