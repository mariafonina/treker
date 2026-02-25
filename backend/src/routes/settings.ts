import { Hono } from 'hono';
import { validateTelegramWebAppData, extractUserFromInitData } from '../auth';
import DatabaseManager from '../db/database';

type Env = { Variables: { user: any; db: DatabaseManager } };
const settings = new Hono<Env>();

// Middleware to authenticate and get user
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

settings.use('*', authMiddleware);

// Get user settings
settings.get('/', async (c) => {
  try {
    const user = c.get('user');
    
    return c.json({
      success: true,
      settings: {
        timezone: user.timezone,
        reminder_morning: user.reminder_morning,
        reminder_evening: user.reminder_evening,
        reminder_enabled: user.reminder_enabled,
        language_code: user.language_code
      }
    });
  } catch (error) {
    console.error('Get settings error:', error);
    return c.json({ error: 'Failed to fetch settings' }, 500);
  }
});

// Update user settings
settings.patch('/', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const updates = await c.req.json();

    // Validate allowed fields
    const allowedFields = ['timezone', 'reminder_morning', 'reminder_evening', 'reminder_enabled', 'language_code'];
    const filteredUpdates = Object.keys(updates)
      .filter(key => allowedFields.includes(key))
      .reduce((obj, key) => {
        obj[key] = updates[key];
        return obj;
      }, {} as any);

    if (Object.keys(filteredUpdates).length === 0) {
      return c.json({ error: 'No valid fields to update' }, 400);
    }

    // Validate time format for reminders (HH:MM)
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (filteredUpdates.reminder_morning && !timeRegex.test(filteredUpdates.reminder_morning)) {
      return c.json({ error: 'Invalid morning reminder time format. Use HH:MM' }, 400);
    }
    if (filteredUpdates.reminder_evening && !timeRegex.test(filteredUpdates.reminder_evening)) {
      return c.json({ error: 'Invalid evening reminder time format. Use HH:MM' }, 400);
    }

    // Validate timezone (basic check)
    if (filteredUpdates.timezone && typeof filteredUpdates.timezone !== 'string') {
      return c.json({ error: 'Invalid timezone format' }, 400);
    }

    // Validate reminder_enabled (boolean)
    if (filteredUpdates.reminder_enabled !== undefined && typeof filteredUpdates.reminder_enabled !== 'boolean') {
      return c.json({ error: 'reminder_enabled must be a boolean' }, 400);
    }

    db.updateUserSettings(user.id, filteredUpdates);
    
    // Get updated user data
    const updatedUser = db.getUserByTelegramId(user.telegram_id);
    
    return c.json({
      success: true,
      settings: {
        timezone: updatedUser!.timezone,
        reminder_morning: updatedUser!.reminder_morning,
        reminder_evening: updatedUser!.reminder_evening,
        reminder_enabled: updatedUser!.reminder_enabled,
        language_code: updatedUser!.language_code
      },
      message: 'Settings updated successfully'
    });
  } catch (error) {
    console.error('Update settings error:', error);
    return c.json({ error: 'Failed to update settings' }, 500);
  }
});

export default settings;