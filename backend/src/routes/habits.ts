import { Hono } from 'hono';
import { validateTelegramWebAppData, extractUserFromInitData } from '../auth';
import DatabaseManager from '../db/database';

type Env = { Variables: { user: any; db: DatabaseManager } };
const habits = new Hono<Env>();

// Middleware to authenticate and get user
async function authMiddleware(c: any, next: any) {
  try {
    const authHeader = c.req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json({ error: 'Missing or invalid authorization header' }, 401);
    }

    const initData = authHeader.substring(7); // Remove 'Bearer ' prefix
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

habits.use('*', authMiddleware);

// Get habits with stats
habits.get('/', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const date = c.req.query('date') || new Date().toISOString().split('T')[0];

    const habitsWithStats = db.getHabitsWithStats(user.id, date);
    
    return c.json({
      success: true,
      habits: habitsWithStats,
      date
    });
  } catch (error) {
    console.error('Get habits error:', error);
    return c.json({ error: 'Failed to fetch habits' }, 500);
  }
});

// Create habit
habits.post('/', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const { title, emoji, color, frequency_type, frequency_value, freeze_allowed } = await c.req.json();

    if (!title || title.trim().length === 0) {
      return c.json({ error: 'Title is required' }, 400);
    }

    // Get max sort_order for user
    const existingHabits = db.getHabits(user.id);
    const maxSortOrder = existingHabits.length > 0 ? Math.max(...existingHabits.map(h => h.sort_order)) : -1;

    const habit = db.createHabit({
      user_id: user.id,
      title: title.trim(),
      emoji: emoji || '✅',
      color: color || '#007AFF',
      frequency_type: frequency_type || 'daily',
      frequency_value: frequency_value || 1,
      freeze_allowed: freeze_allowed || false,
      sort_order: maxSortOrder + 1,
      archived: false
    });

    return c.json({
      success: true,
      habit
    });
  } catch (error) {
    console.error('Create habit error:', error);
    return c.json({ error: 'Failed to create habit' }, 500);
  }
});

// Update habit
habits.patch('/:id', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const habitId = parseInt(c.req.param('id'));
    const updates = await c.req.json();

    const habit = db.getHabit(habitId);
    if (!habit || habit.user_id !== user.id) {
      return c.json({ error: 'Habit not found' }, 404);
    }

    // Remove fields that shouldn't be updated directly
    const allowedFields = ['title', 'emoji', 'color', 'frequency_type', 'frequency_value', 'freeze_allowed', 'archived'];
    const filteredUpdates = Object.keys(updates)
      .filter(key => allowedFields.includes(key))
      .reduce((obj, key) => {
        obj[key] = updates[key];
        return obj;
      }, {} as any);

    if (Object.keys(filteredUpdates).length === 0) {
      return c.json({ error: 'No valid fields to update' }, 400);
    }

    db.updateHabit(habitId, filteredUpdates);
    
    const updatedHabit = db.getHabit(habitId);
    return c.json({
      success: true,
      habit: updatedHabit
    });
  } catch (error) {
    console.error('Update habit error:', error);
    return c.json({ error: 'Failed to update habit' }, 500);
  }
});

// Delete habit
habits.delete('/:id', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const habitId = parseInt(c.req.param('id'));

    const habit = db.getHabit(habitId);
    if (!habit || habit.user_id !== user.id) {
      return c.json({ error: 'Habit not found' }, 404);
    }

    db.deleteHabit(habitId);
    
    return c.json({
      success: true,
      message: 'Habit deleted successfully'
    });
  } catch (error) {
    console.error('Delete habit error:', error);
    return c.json({ error: 'Failed to delete habit' }, 500);
  }
});

// Reorder habits
habits.patch('/reorder', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const { habitIds } = await c.req.json();

    if (!Array.isArray(habitIds)) {
      return c.json({ error: 'habitIds must be an array' }, 400);
    }

    // Verify all habits belong to the user
    const userHabits = db.getHabits(user.id);
    const userHabitIds = userHabits.map(h => h.id);
    
    for (const id of habitIds) {
      if (!userHabitIds.includes(id)) {
        return c.json({ error: `Habit ${id} not found or not owned by user` }, 400);
      }
    }

    db.reorderHabits(habitIds);
    
    return c.json({
      success: true,
      message: 'Habits reordered successfully'
    });
  } catch (error) {
    console.error('Reorder habits error:', error);
    return c.json({ error: 'Failed to reorder habits' }, 500);
  }
});

export default habits;