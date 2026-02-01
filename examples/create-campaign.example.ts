/**
 * Example: Creating and launching a prospecting campaign
 *
 * This example demonstrates how to:
 * 1. Create prospects
 * 2. Create a campaign with targeting
 * 3. Add prospects to the campaign
 * 4. Launch the campaign
 */

import { prospectService } from '../src/services/prospect.service';
import { campaignService } from '../src/services/campaign.service';
import { CompanySize } from '@prisma/client';

async function main() {
  console.log('🚀 Creating a prospecting campaign...\n');

  // Step 1: Create some prospects
  console.log('📝 Creating prospects...');
  const prospects = await prospectService.bulkCreateProspects([
    {
      email: 'cto@techcorp.com',
      firstName: 'Jean',
      lastName: 'Dupont',
      company: 'TechCorp',
      jobTitle: 'CTO',
      location: 'Paris, France',
      companySize: CompanySize.LARGE,
      sector: 'Technology',
    },
    {
      email: 'ceo@startup.fr',
      firstName: 'Marie',
      lastName: 'Martin',
      company: 'StartupXYZ',
      jobTitle: 'CEO',
      location: 'Lyon, France',
      companySize: CompanySize.SMALL,
      sector: 'SaaS',
    },
    {
      email: 'vp.eng@enterprise.com',
      firstName: 'Pierre',
      lastName: 'Bernard',
      company: 'Enterprise Inc',
      jobTitle: 'VP Engineering',
      location: 'Marseille, France',
      companySize: CompanySize.ENTERPRISE,
      sector: 'Technology',
    },
  ]);

  console.log(`✓ Created ${prospects} prospects\n`);

  // Step 2: Create a campaign
  console.log('📧 Creating campaign...');
  const campaign = await campaignService.createCampaign({
    name: 'Q1 2026 - Tech Leaders Outreach',
    subject: 'Transformez votre infrastructure IT avec {{companyName}}',
    bodyHtml: `
      <html>
        <body style="font-family: Arial, sans-serif;">
          <p>Bonjour {{firstName}},</p>

          <p>
            Je vois que vous êtes {{jobTitle}} chez {{company}}.
            Je me permets de vous contacter car nous aidons des entreprises comme la vôtre
            à optimiser leur infrastructure IT.
          </p>

          <p>
            Nos solutions permettent de :
          </p>
          <ul>
            <li>Réduire les coûts d'infrastructure de 40%</li>
            <li>Améliorer la disponibilité à 99.99%</li>
            <li>Accélérer le déploiement de 10x</li>
          </ul>

          <p>
            Seriez-vous disponible pour un échange de 15 minutes cette semaine ?
          </p>

          <p>
            Cordialement,<br>
            L'équipe {{companyName}}
          </p>

          <hr>
          <small>
            Vous ne souhaitez plus recevoir nos emails ?
            <a href="https://yourcompany.com/unsubscribe?email={{email}}">Se désinscrire</a>
          </small>
        </body>
      </html>
    `,
    bodyText: `
      Bonjour {{firstName}},

      Je vois que vous êtes {{jobTitle}} chez {{company}}.
      Je me permets de vous contacter car nous aidons des entreprises comme la vôtre
      à optimiser leur infrastructure IT.

      Nos solutions permettent de :
      - Réduire les coûts d'infrastructure de 40%
      - Améliorer la disponibilité à 99.99%
      - Accélérer le déploiement de 10x

      Seriez-vous disponible pour un échange de 15 minutes cette semaine ?

      Cordialement,
      L'équipe {{companyName}}
    `,
    targetCriteria: {
      jobTitles: ['CTO', 'CEO', 'VP Engineering', 'CIO'],
      locations: ['Paris, France', 'Lyon, France', 'Marseille, France'],
      companySizes: [CompanySize.MEDIUM, CompanySize.LARGE, CompanySize.ENTERPRISE],
      sectors: ['Technology', 'SaaS'],
    },
    dailyLimit: 500,
    startDate: new Date(),
  });

  console.log(`✓ Created campaign: ${campaign.name} (${campaign.id})\n`);

  // Step 3: Add prospects to campaign
  console.log('👥 Adding prospects to campaign...');
  const addedCount = await campaignService.addProspectsToCampaign(campaign.id);
  console.log(`✓ Added ${addedCount} prospects to campaign\n`);

  // Step 4: Get campaign stats before launch
  console.log('📊 Campaign stats before launch:');
  const statsBefore = await campaignService.getCampaignStats(campaign.id);
  console.log(JSON.stringify(statsBefore, null, 2));
  console.log();

  // Step 5: Launch the campaign
  console.log('🚀 Starting campaign...');
  const activeCampaign = await campaignService.startCampaign(campaign.id);
  console.log(`✓ Campaign started! Status: ${activeCampaign.status}\n`);

  console.log('✅ Campaign setup complete!');
  console.log('\nThe scheduler will process this campaign every 30 minutes.');
  console.log('Emails will be sent respecting the daily and hourly limits.\n');

  // Example: Monitor campaign progress
  console.log('💡 To monitor progress, you can:');
  console.log(`   - View stats: GET /api/campaigns/${campaign.id}/stats`);
  console.log(`   - Pause: POST /api/campaigns/${campaign.id}/pause`);
  console.log(`   - View overall stats: GET /api/stats/overview`);
}

main()
  .then(() => {
    console.log('\n✅ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
