import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import * as path from 'path';
import * as fs from 'fs';

// Import routes
import auth from './routes/auth';
import habits from './routes/habits';
import completions from './routes/completions';
import stats from './routes/stats';
import settings from './routes/settings';

// Import bot
import HabitBot from './bot/bot';
import ReminderScheduler from './bot/scheduler';
import DatabaseManager from './db/database';

// Load environment variables
import * as dotenv from 'dotenv';
dotenv.config();

const app = new Hono();

// Middleware
app.use('*', logger());
app.use('*', prettyJSON());
app.use('*', cors({
  origin: ['https://t.me', 'https://web.telegram.org', process.env.WEBAPP_URL || 'http://localhost:5173'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Health check
app.get('/', (c) => {
  return c.json({
    success: true,
    message: 'Habit Tracker API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API routes
app.route('/api', auth);
app.route('/api/habits', habits);
app.route('/api/completions', completions);
app.route('/api/stats', stats);
app.route('/api/settings', settings);

// Error handling
app.onError((err, c) => {
  console.error('Application error:', err);
  return c.json({
    success: false,
    error: 'Internal server error',
    message: err.message
  }, 500);
});

// 404 handler
app.notFound((c) => {
  return c.json({
    success: false,
    error: 'Not found',
    message: 'The requested endpoint was not found'
  }, 404);
});

// Initialize database
async function initializeDatabase() {
  try {
    console.log('📁 Initializing database...');
    const db = new DatabaseManager();
    console.log('✅ Database initialized successfully');
    return db;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Initialize bot and scheduler
async function initializeBot() {
  const botToken = process.env.BOT_TOKEN;
  if (!botToken) {
    console.warn('⚠️ BOT_TOKEN not found. Bot features will be disabled.');
    return null;
  }

  try {
    console.log('🤖 Initializing bot...');
    const bot = new HabitBot(botToken);
    
    // Start bot
    await bot.start();
    
    // Initialize and start scheduler
    const scheduler = new ReminderScheduler(bot);
    scheduler.start();
    
    console.log('✅ Bot and scheduler initialized successfully');
    return { bot, scheduler };
  } catch (error) {
    console.error('❌ Bot initialization failed:', error);
    console.warn('⚠️ Continuing without bot features...');
    return null;
  }
}

// Graceful shutdown
function setupGracefulShutdown(bot?: HabitBot, scheduler?: ReminderScheduler) {
  const cleanup = async () => {
    console.log('\n🛑 Shutting down gracefully...');
    
    if (scheduler) {
      scheduler.stop();
    }
    
    if (bot) {
      await bot.stop();
    }
    
    console.log('✅ Shutdown complete');
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

// Main function
async function main() {
  console.log('🚀 Starting Habit Tracker Backend...');

  // Initialize database
  const db = await initializeDatabase();

  // Initialize bot (optional)
  const botServices = await initializeBot();

  // Setup graceful shutdown
  setupGracefulShutdown(botServices?.bot, botServices?.scheduler);

  // Start server
  const port = parseInt(process.env.PORT || '3000');
  const hostname = process.env.HOST || '0.0.0.0';

  console.log(`🌐 Starting server on ${hostname}:${port}`);
  
  serve({
    fetch: app.fetch,
    port,
    hostname,
  }, (info) => {
    console.log(`✅ Server running at http://${info.address}:${info.port}`);
    console.log(`📱 WebApp URL: ${process.env.WEBAPP_URL || 'http://localhost:5173'}`);
    console.log('🎯 Habit Tracker Backend is ready!');
  });
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the application
if (require.main === module) {
  main().catch((error) => {
    console.error('💥 Failed to start application:', error);
    process.exit(1);
  });
}

export default app;