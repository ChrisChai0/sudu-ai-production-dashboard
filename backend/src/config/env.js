const path = require('path');
const dotenv = require('dotenv');

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be set when NODE_ENV=production');
}

const ORDER_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);

const STATUS_TRANSITIONS = Object.freeze({
  Pending: 'In Progress',
  'In Progress': 'Completed',
  Completed: 'Pending',
});

const PRIORITY_LEVELS = Object.freeze({
  CRITICAL: 'Critical',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
});

const config = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest: process.env.NODE_ENV === 'test',
  isProduction: process.env.NODE_ENV === 'production',
  dbPath:
    process.env.NODE_ENV === 'test'
      ? ':memory:'
      : process.env.DB_PATH || path.resolve(__dirname, '../../data/sudu_orders.db'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'sudu-ai-dev-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  demoUser: {
    email: process.env.DEMO_USER_EMAIL || 'manager@sudu.ai',
    password: process.env.DEMO_USER_PASSWORD || 'SuDuDemo2026!',
    name: 'Floor Manager',
    role: 'production_manager',
  },
};

module.exports = {
  config,
  ORDER_STATUSES,
  STATUS_TRANSITIONS,
  PRIORITY_LEVELS,
};
