import prisma from '../db/client';
import { Prospect, ProspectStatus, CompanySize, Prisma } from '@prisma/client';

export interface CreateProspectInput {
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  jobTitle?: string;
  location?: string;
  companySize?: CompanySize;
  sector?: string;
  customFields?: Record<string, any>;
  source?: string;
}

export interface UpdateProspectInput {
  firstName?: string;
  lastName?: string;
  company?: string;
  jobTitle?: string;
  location?: string;
  companySize?: CompanySize;
  sector?: string;
  customFields?: Record<string, any>;
  status?: ProspectStatus;
  source?: string;
}

export interface ProspectFilters {
  status?: ProspectStatus;
  jobTitles?: string[];
  locations?: string[];
  companySizes?: CompanySize[];
  sectors?: string[];
  search?: string;
}

export class ProspectService {
  async createProspect(input: CreateProspectInput): Promise<Prospect> {
    return await prisma.prospect.create({
      data: {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        company: input.company,
        jobTitle: input.jobTitle,
        location: input.location,
        companySize: input.companySize,
        sector: input.sector,
        customFields: input.customFields as Prisma.InputJsonValue,
        source: input.source,
        status: ProspectStatus.ACTIVE,
      },
    });
  }

  async bulkCreateProspects(prospects: CreateProspectInput[]): Promise<number> {
    const result = await prisma.prospect.createMany({
      data: prospects.map((p) => ({
        email: p.email,
        firstName: p.firstName,
        lastName: p.lastName,
        company: p.company,
        jobTitle: p.jobTitle,
        location: p.location,
        companySize: p.companySize,
        sector: p.sector,
        customFields: p.customFields as Prisma.InputJsonValue,
        source: p.source,
        status: ProspectStatus.ACTIVE,
      })),
      skipDuplicates: true,
    });

    return result.count;
  }

  async updateProspect(id: string, input: UpdateProspectInput): Promise<Prospect> {
    return await prisma.prospect.update({
      where: { id },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        company: input.company,
        jobTitle: input.jobTitle,
        location: input.location,
        companySize: input.companySize,
        sector: input.sector,
        customFields: input.customFields as Prisma.InputJsonValue,
        status: input.status,
        source: input.source,
      },
    });
  }

  async getProspect(id: string): Promise<Prospect | null> {
    return await prisma.prospect.findUnique({
      where: { id },
    });
  }

  async getProspectByEmail(email: string): Promise<Prospect | null> {
    return await prisma.prospect.findUnique({
      where: { email },
    });
  }

  async listProspects(filters?: ProspectFilters, skip = 0, take = 50): Promise<Prospect[]> {
    const where: Prisma.ProspectWhereInput = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.jobTitles && filters.jobTitles.length > 0) {
      where.jobTitle = { in: filters.jobTitles };
    }

    if (filters?.locations && filters.locations.length > 0) {
      where.location = { in: filters.locations };
    }

    if (filters?.companySizes && filters.companySizes.length > 0) {
      where.companySize = { in: filters.companySizes };
    }

    if (filters?.sectors && filters.sectors.length > 0) {
      where.sector = { in: filters.sectors };
    }

    if (filters?.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { company: { contains: filters.search, mode: 'insensitive' } },
        { jobTitle: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return await prisma.prospect.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteProspect(id: string): Promise<void> {
    await prisma.prospect.delete({
      where: { id },
    });
  }

  async unsubscribeProspect(email: string): Promise<Prospect> {
    return await prisma.prospect.update({
      where: { email },
      data: { unsubscribed: true },
    });
  }

  async countProspects(filters?: ProspectFilters): Promise<number> {
    const where: Prisma.ProspectWhereInput = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.jobTitles && filters.jobTitles.length > 0) {
      where.jobTitle = { in: filters.jobTitles };
    }

    if (filters?.locations && filters.locations.length > 0) {
      where.location = { in: filters.locations };
    }

    if (filters?.companySizes && filters.companySizes.length > 0) {
      where.companySize = { in: filters.companySizes };
    }

    if (filters?.sectors && filters.sectors.length > 0) {
      where.sector = { in: filters.sectors };
    }

    return await prisma.prospect.count({ where });
  }

  async getProspectStats() {
    const [total, active, unsubscribed, byStatus] = await Promise.all([
      prisma.prospect.count(),
      prisma.prospect.count({ where: { status: ProspectStatus.ACTIVE } }),
      prisma.prospect.count({ where: { unsubscribed: true } }),
      prisma.prospect.groupBy({
        by: ['status'],
        _count: true,
      }),
    ]);

    return {
      total,
      active,
      unsubscribed,
      byStatus: byStatus.reduce(
        (acc, stat) => {
          acc[stat.status] = stat._count;
          return acc;
        },
        {} as Record<string, number>
      ),
    };
  }
}

export const prospectService = new ProspectService();
