import { Hono } from 'hono';
import { validateTelegramWebAppData, extractUserFromInitData } from '../auth';
import DatabaseManager from '../db/database';

type Env = { Variables: { user: any; db: DatabaseManager } };
const completions = new Hono<Env>();

// Middleware to authenticate and get user (same as habits.ts)
async function authMiddleware(c: any, next: any) {
  try {
    const authHeader = c.req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json({ error: 'Missing or invalid authorization header' }, 401);
    }

    const initData = authHeader.substring(7);
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      return c.json({ error: 'Bot token not configured' }, 500);
    }

    const validatedData = validateTelegramWebAppData(initData, botToken);
    if (!validatedData) {
      return c.json({ error: 'Invalid authorization' }, 401);
    }

    const telegramUser = extractUserFromInitData(validatedData);
    if (!telegramUser) {
      return c.json({ error: 'User data not found' }, 400);
    }

    const db = new DatabaseManager();
    const user = db.getUserByTelegramId(telegramUser.id);
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    c.set('user', user);
    c.set('db', db);
    await next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return c.json({ error: 'Authentication failed' }, 401);
  }
}

completions.use('*', authMiddleware);

// Get completions for a date range
completions.get('/', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const fromDate = c.req.query('from') || new Date().toISOString().split('T')[0];
    const toDate = c.req.query('to') || fromDate;

    const userHabits = db.getHabits(user.id);
    const habitIds = userHabits.map(h => h.id);

    if (habitIds.length === 0) {
      return c.json({
        success: true,
        completions: [],
        habits: [],
        from: fromDate,
        to: toDate
      });
    }

    const completionsData = db.getCompletions(habitIds, fromDate, toDate);
    
    return c.json({
      success: true,
      completions: completionsData,
      habits: userHabits,
      from: fromDate,
      to: toDate
    });
  } catch (error) {
    console.error('Get completions error:', error);
    return c.json({ error: 'Failed to fetch completions' }, 500);
  }
});

// Toggle completion for a habit on a specific date
completions.post('/', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const { habit_id, date } = await c.req.json();

    if (!habit_id || !date) {
      return c.json({ error: 'habit_id and date are required' }, 400);
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return c.json({ error: 'Invalid date format. Use YYYY-MM-DD' }, 400);
    }

    // Check if habit belongs to user
    const habit = db.getHabit(habit_id);
    if (!habit || habit.user_id !== user.id) {
      return c.json({ error: 'Habit not found' }, 404);
    }

    const completed = db.toggleCompletion(habit_id, date);
    
    return c.json({
      success: true,
      habit_id,
      date,
      completed,
      message: completed ? 'Habit marked as completed' : 'Habit marked as not completed'
    });
  } catch (error) {
    console.error('Toggle completion error:', error);
    return c.json({ error: 'Failed to toggle completion' }, 500);
  }
});

export default completions;