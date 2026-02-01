import { Router, Request, Response } from 'express';
import { prospectService } from '../services/prospect.service';
import { ProspectStatus, CompanySize } from '@prisma/client';

const router = Router();

// Create a single prospect
router.post('/', async (req: Request, res: Response) => {
  try {
    const prospect = await prospectService.createProspect(req.body);
    res.status(201).json(prospect);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create prospect' });
  }
});

// Bulk create prospects
router.post('/bulk', async (req: Request, res: Response) => {
  try {
    const { prospects } = req.body;
    if (!Array.isArray(prospects)) {
      return res.status(400).json({ error: 'prospects must be an array' });
    }

    const count = await prospectService.bulkCreateProspects(prospects);
    res.status(201).json({ count, message: `${count} prospects created` });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create prospects' });
  }
});

// Get prospect by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const prospect = await prospectService.getProspect(req.params.id);
    if (!prospect) {
      return res.status(404).json({ error: 'Prospect not found' });
    }
    res.json(prospect);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get prospect' });
  }
});

// List prospects with filters
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      status,
      jobTitles,
      locations,
      companySizes,
      sectors,
      search,
      skip,
      take,
    } = req.query;

    const filters = {
      status: status as ProspectStatus | undefined,
      jobTitles: jobTitles ? (Array.isArray(jobTitles) ? jobTitles : [jobTitles]) as string[] : undefined,
      locations: locations ? (Array.isArray(locations) ? locations : [locations]) as string[] : undefined,
      companySizes: companySizes ? (Array.isArray(companySizes) ? companySizes : [companySizes]) as CompanySize[] : undefined,
      sectors: sectors ? (Array.isArray(sectors) ? sectors : [sectors]) as string[] : undefined,
      search: search as string | undefined,
    };

    const prospects = await prospectService.listProspects(
      filters,
      skip ? parseInt(skip as string) : 0,
      take ? parseInt(take as string) : 50
    );

    const total = await prospectService.countProspects(filters);

    res.json({
      prospects,
      total,
      skip: skip ? parseInt(skip as string) : 0,
      take: take ? parseInt(take as string) : 50,
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to list prospects' });
  }
});

// Update prospect
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const prospect = await prospectService.updateProspect(req.params.id, req.body);
    res.json(prospect);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update prospect' });
  }
});

// Delete prospect
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prospectService.deleteProspect(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete prospect' });
  }
});

// Unsubscribe prospect
router.post('/unsubscribe', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'email is required' });
    }

    const prospect = await prospectService.unsubscribeProspect(email);
    res.json({ message: 'Unsubscribed successfully', prospect });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to unsubscribe' });
  }
});

// Get prospect stats
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const stats = await prospectService.getProspectStats();
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get stats' });
  }
});

export default router;
