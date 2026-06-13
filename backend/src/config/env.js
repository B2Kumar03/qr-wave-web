import dotenv from 'dotenv'

dotenv.config()

const defaults = {
  PORT: '5000',
  NODE_ENV: 'development',
  JWT_SECRET: 'qrwave_super_secret_jwt_key_change_in_production_2025',
  JWT_EXPIRES_IN: '7d',
  JWT_REFRESH_SECRET: 'qrwave_refresh_secret_change_in_production_2025',
  JWT_REFRESH_EXPIRES_IN: '30d',
  FRONTEND_URL: 'http://localhost:3000',
  SHORT_LINK_DOMAIN: 'localhost:5000',
  SMTP_HOST: 'smtp.mailtrap.io',
  SMTP_PORT: '2525',
  SMTP_FROM: 'noreply@qrwave.app',
}

function getEnv(key) {
  return process.env[key] ?? defaults[key]
}

if (!process.env.JWT_SECRET) {
  console.warn('[env] JWT_SECRET not set — using default (dev only)')
}

export const env = {
  port: parseInt(getEnv('PORT'), 10) || 5000,
  nodeEnv: getEnv('NODE_ENV'),
  jwtSecret: getEnv('JWT_SECRET'),
  jwtExpiresIn: getEnv('JWT_EXPIRES_IN'),
  jwtRefreshSecret: getEnv('JWT_REFRESH_SECRET'),
  jwtRefreshExpiresIn: getEnv('JWT_REFRESH_EXPIRES_IN'),
  frontendUrl: getEnv('FRONTEND_URL'),
  shortLinkDomain: getEnv('SHORT_LINK_DOMAIN'),
  smtp: {
    host: getEnv('SMTP_HOST'),
    port: parseInt(getEnv('SMTP_PORT'), 10) || 2525,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: getEnv('SMTP_FROM'),
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  },
  corsOrigins: [
    getEnv('FRONTEND_URL'),
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
  ].filter((v, i, a) => v && a.indexOf(v) === i),
}

export default env
