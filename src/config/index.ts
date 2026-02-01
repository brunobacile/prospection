import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database
  databaseUrl: process.env.DATABASE_URL || '',

  // Email SMTP
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },

  // Email limits
  emailLimits: {
    daily: parseInt(process.env.DAILY_EMAIL_LIMIT || '1000', 10),
    hourly: parseInt(process.env.HOURLY_EMAIL_LIMIT || '50', 10),
    concurrent: parseInt(process.env.CONCURRENT_EMAILS || '5', 10),
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  // Email defaults
  email: {
    from: process.env.FROM_EMAIL || 'noreply@example.com',
    fromName: process.env.FROM_NAME || 'Prospection System',
  },

  // Company
  company: {
    name: process.env.COMPANY_NAME || 'Your Company',
  },
};
