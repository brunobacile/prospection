import express from 'express';
import { config } from './config';
import { schedulerService } from './services/scheduler.service';
import { emailService } from './services/email.service';
import prospectsRoutes from './routes/prospects.routes';
import campaignsRoutes from './routes/campaigns.routes';
import statsRoutes from './routes/stats.routes';

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/prospects', prospectsRoutes);
app.use('/api/campaigns', campaignsRoutes);
app.use('/api/stats', statsRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Email Prospection Automation',
    version: '1.0.0',
    endpoints: {
      prospects: '/api/prospects',
      campaigns: '/api/campaigns',
      stats: '/api/stats',
      health: '/health',
    },
  });
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: config.nodeEnv === 'development' ? err.message : undefined,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
async function startServer() {
  try {
    // Verify SMTP connection
    console.log('Verifying SMTP connection...');
    const smtpConnected = await emailService.verifyConnection();
    if (smtpConnected) {
      console.log('✓ SMTP connection verified');
    } else {
      console.warn('⚠ SMTP connection failed - emails will not be sent');
    }

    // Start scheduler
    schedulerService.start();
    console.log('✓ Scheduler started');

    // Start HTTP server
    app.listen(config.port, () => {
      console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Email Prospection Automation
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Server:    http://localhost:${config.port}
  Environment: ${config.nodeEnv}

  Daily Limit:  ${config.emailLimits.daily} emails
  Hourly Limit: ${config.emailLimits.hourly} emails

  API Endpoints:
  - GET  /health
  - POST /api/prospects
  - GET  /api/prospects
  - POST /api/campaigns
  - GET  /api/campaigns
  - GET  /api/stats/overview

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  schedulerService.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  schedulerService.stop();
  process.exit(0);
});

startServer();
