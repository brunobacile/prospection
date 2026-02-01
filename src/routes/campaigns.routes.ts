import { Router, Request, Response } from 'express';
import { campaignService } from '../services/campaign.service';
import { queueService } from '../services/queue.service';
import { CampaignStatus } from '@prisma/client';

const router = Router();

// Create a campaign
router.post('/', async (req: Request, res: Response) => {
  try {
    const campaign = await campaignService.createCampaign(req.body);
    res.status(201).json(campaign);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create campaign' });
  }
});

// Get campaign by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const campaign = await campaignService.getCampaign(req.params.id);
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    res.json(campaign);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get campaign' });
  }
});

// List campaigns
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const campaigns = await campaignService.listCampaigns(status as CampaignStatus | undefined);
    res.json({ campaigns, total: campaigns.length });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to list campaigns' });
  }
});

// Update campaign
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const campaign = await campaignService.updateCampaign(req.params.id, req.body);
    res.json(campaign);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update campaign' });
  }
});

// Delete campaign
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await campaignService.deleteCampaign(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete campaign' });
  }
});

// Add prospects to campaign
router.post('/:id/prospects', async (req: Request, res: Response) => {
  try {
    const { targetCriteria } = req.body;
    const count = await campaignService.addProspectsToCampaign(req.params.id, targetCriteria);
    res.json({ count, message: `${count} prospects added to campaign` });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to add prospects' });
  }
});

// Start campaign
router.post('/:id/start', async (req: Request, res: Response) => {
  try {
    const campaign = await campaignService.startCampaign(req.params.id);

    // Queue the campaign for immediate processing
    await queueService.queueCampaign(campaign.id);

    res.json({ campaign, message: 'Campaign started and queued for processing' });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to start campaign' });
  }
});

// Pause campaign
router.post('/:id/pause', async (req: Request, res: Response) => {
  try {
    const campaign = await campaignService.pauseCampaign(req.params.id);
    res.json({ campaign, message: 'Campaign paused' });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to pause campaign' });
  }
});

// Complete campaign
router.post('/:id/complete', async (req: Request, res: Response) => {
  try {
    const campaign = await campaignService.completeCampaign(req.params.id);
    res.json({ campaign, message: 'Campaign completed' });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to complete campaign' });
  }
});

// Get campaign stats
router.get('/:id/stats', async (req: Request, res: Response) => {
  try {
    const stats = await campaignService.getCampaignStats(req.params.id);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get campaign stats' });
  }
});

export default router;
