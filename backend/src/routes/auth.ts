import { Hono } from 'hono';
import { validateTelegramWebAppData, extractUserFromInitData } from '../auth';
import DatabaseManager from '../db/database';

const auth = new Hono();

auth.post('/auth', async (c) => {
  try {
    const { initData } = await c.req.json();
    
    if (!initData) {
      return c.json({ error: 'Missing initData' }, 400);
    }

    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      return c.json({ error: 'Bot token not configured' }, 500);
    }

    const validatedData = validateTelegramWebAppData(initData, botToken);
    if (!validatedData) {
      return c.json({ error: 'Invalid initData' }, 401);
    }

    const telegramUser = extractUserFromInitData(validatedData);
    if (!telegramUser) {
      return c.json({ error: 'User data not found' }, 400);
    }

    const db = new DatabaseManager();
    let user = db.getUserByTelegramId(telegramUser.id);
    
    if (!user) {
      // Create new user and default habits
      user = db.createUser(telegramUser);
      db.createDefaultHabits(user.id);
    }

    return c.json({
      success: true,
      user: {
        id: user.id,
        telegram_id: user.telegram_id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        language_code: user.language_code,
        timezone: user.timezone,
        reminder_morning: user.reminder_morning,
        reminder_evening: user.reminder_evening,
        reminder_enabled: user.reminder_enabled
      }
    });

  } catch (error) {
    console.error('Auth error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

export default auth;