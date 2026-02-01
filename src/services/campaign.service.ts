import prisma from '../db/client';
import {
  Campaign,
  CampaignStatus,
  CampaignProspectStatus,
  EmailStatus,
  Prospect,
  Prisma,
  CompanySize,
} from '@prisma/client';

export interface TargetCriteria {
  jobTitles?: string[];
  locations?: string[];
  companySizes?: CompanySize[];
  sectors?: string[];
}

export interface CreateCampaignInput {
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  targetCriteria?: TargetCriteria;
  dailyLimit?: number;
  startDate?: Date;
  endDate?: Date;
}

export class CampaignService {
  async createCampaign(input: CreateCampaignInput): Promise<Campaign> {
    const campaign = await prisma.campaign.create({
      data: {
        name: input.name,
        subject: input.subject,
        bodyHtml: input.bodyHtml,
        bodyText: input.bodyText,
        targetCriteria: input.targetCriteria as Prisma.InputJsonValue,
        dailyLimit: input.dailyLimit || 300,
        startDate: input.startDate,
        endDate: input.endDate,
        status: CampaignStatus.DRAFT,
      },
    });

    return campaign;
  }

  async updateCampaign(id: string, input: Partial<CreateCampaignInput>): Promise<Campaign> {
    const campaign = await prisma.campaign.update({
      where: { id },
      data: {
        name: input.name,
        subject: input.subject,
        bodyHtml: input.bodyHtml,
        bodyText: input.bodyText,
        targetCriteria: input.targetCriteria as Prisma.InputJsonValue,
        dailyLimit: input.dailyLimit,
        startDate: input.startDate,
        endDate: input.endDate,
      },
    });

    return campaign;
  }

  async getCampaign(id: string): Promise<Campaign | null> {
    return await prisma.campaign.findUnique({
      where: { id },
    });
  }

  async listCampaigns(status?: CampaignStatus): Promise<Campaign[]> {
    return await prisma.campaign.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteCampaign(id: string): Promise<void> {
    await prisma.campaign.delete({
      where: { id },
    });
  }

  async addProspectsToCampaign(campaignId: string, targetCriteria?: TargetCriteria): Promise<number> {
    const campaign = await this.getCampaign(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    // Use campaign's criteria if not provided
    const criteria = targetCriteria || (campaign.targetCriteria as TargetCriteria);

    // Build where clause for prospect filtering
    const where: Prisma.ProspectWhereInput = {
      status: 'ACTIVE',
      unsubscribed: false,
    };

    if (criteria?.jobTitles && criteria.jobTitles.length > 0) {
      where.jobTitle = { in: criteria.jobTitles };
    }

    if (criteria?.locations && criteria.locations.length > 0) {
      where.location = { in: criteria.locations };
    }

    if (criteria?.companySizes && criteria.companySizes.length > 0) {
      where.companySize = { in: criteria.companySizes };
    }

    if (criteria?.sectors && criteria.sectors.length > 0) {
      where.sector = { in: criteria.sectors };
    }

    // Get matching prospects
    const prospects = await prisma.prospect.findMany({
      where,
    });

    // Add prospects to campaign (skip if already added)
    let added = 0;
    for (const prospect of prospects) {
      try {
        await prisma.campaignProspect.create({
          data: {
            campaignId,
            prospectId: prospect.id,
            status: CampaignProspectStatus.PENDING,
          },
        });
        added++;
      } catch (error) {
        // Skip if already exists (unique constraint)
        continue;
      }
    }

    return added;
  }

  async startCampaign(id: string): Promise<Campaign> {
    const campaign = await this.getCampaign(id);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    if (campaign.status !== CampaignStatus.DRAFT && campaign.status !== CampaignStatus.PAUSED) {
      throw new Error('Campaign cannot be started from current status');
    }

    // Check if campaign has prospects
    const prospectCount = await prisma.campaignProspect.count({
      where: { campaignId: id },
    });

    if (prospectCount === 0) {
      throw new Error('Campaign has no prospects. Add prospects before starting.');
    }

    return await prisma.campaign.update({
      where: { id },
      data: {
        status: CampaignStatus.ACTIVE,
        startDate: campaign.startDate || new Date(),
      },
    });
  }

  async pauseCampaign(id: string): Promise<Campaign> {
    return await prisma.campaign.update({
      where: { id },
      data: { status: CampaignStatus.PAUSED },
    });
  }

  async completeCampaign(id: string): Promise<Campaign> {
    return await prisma.campaign.update({
      where: { id },
      data: {
        status: CampaignStatus.COMPLETED,
        endDate: new Date(),
      },
    });
  }

  async getCampaignStats(id: string) {
    const [total, pending, sent, failed, emailStats] = await Promise.all([
      prisma.campaignProspect.count({
        where: { campaignId: id },
      }),
      prisma.campaignProspect.count({
        where: { campaignId: id, status: CampaignProspectStatus.PENDING },
      }),
      prisma.campaignProspect.count({
        where: { campaignId: id, status: CampaignProspectStatus.SENT },
      }),
      prisma.campaignProspect.count({
        where: { campaignId: id, status: CampaignProspectStatus.FAILED },
      }),
      prisma.emailLog.groupBy({
        by: ['status'],
        where: { campaignId: id },
        _count: true,
      }),
    ]);

    const opens = await prisma.emailLog.count({
      where: {
        campaignId: id,
        opens: { gt: 0 },
      },
    });

    const clicks = await prisma.emailLog.count({
      where: {
        campaignId: id,
        clicks: { gt: 0 },
      },
    });

    return {
      total,
      pending,
      sent,
      failed,
      opens,
      clicks,
      openRate: sent > 0 ? (opens / sent) * 100 : 0,
      clickRate: sent > 0 ? (clicks / sent) * 100 : 0,
      emailStats: emailStats.reduce(
        (acc, stat) => {
          acc[stat.status] = stat._count;
          return acc;
        },
        {} as Record<string, number>
      ),
    };
  }
}

export const campaignService = new CampaignService();
