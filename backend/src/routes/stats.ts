import { Hono } from 'hono';
import { validateTelegramWebAppData, extractUserFromInitData } from '../auth';
import DatabaseManager from '../db/database';

type Env = { Variables: { user: any; db: DatabaseManager } };
const stats = new Hono<Env>();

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

stats.use('*', authMiddleware);

// Get comprehensive stats
stats.get('/', async (c) => {
  try {
    const user = c.get('user');
    const db = c.get('db') as DatabaseManager;
    const period = c.req.query('period') || 'month'; // week, month, year
    const habitId = c.req.query('habit_id');

    const today = new Date().toISOString().split('T')[0];
    let fromDate: string;
    
    switch (period) {
      case 'week':
        fromDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'year':
        fromDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      default: // month
        fromDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    }

    const userHabits = db.getHabits(user.id);
    let targetHabits = userHabits;
    
    if (habitId) {
      const habit = userHabits.find(h => h.id === parseInt(habitId));
      if (!habit) {
        return c.json({ error: 'Habit not found' }, 404);
      }
      targetHabits = [habit];
    }

    const habitIds = targetHabits.map(h => h.id);
    
    if (habitIds.length === 0) {
      return c.json({
        success: true,
        stats: {
          overall: {
            total_habits: 0,
            completion_rate: 0,
            total_days: 0,
            completed_days: 0
          },
          habits: [],
          heatmap: [],
          streaks: []
        },
        period,
        from: fromDate,
        to: today
      });
    }

    const completionsData = db.getCompletions(habitIds, fromDate, today);

    // Calculate overall stats
    const totalPossibleCompletions = habitIds.length * getDaysBetweenDates(fromDate, today);
    const actualCompletions = completionsData.filter(c => c.completed).length;
    const completionRate = totalPossibleCompletions > 0 ? Math.round((actualCompletions / totalPossibleCompletions) * 100) : 0;

    // Calculate per-habit stats
    const habitStats = targetHabits.map(habit => {
      const habitCompletions = completionsData.filter(c => c.habit_id === habit.id);
      const totalDays = getDaysBetweenDates(fromDate, today);
      const completedDays = habitCompletions.filter(c => c.completed).length;
      const habitCompletionRate = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
      
      // Calculate current streak
      const currentStreak = calculateCurrentStreak(habit.id, completionsData, today);
      
      return {
        habit_id: habit.id,
        title: habit.title,
        emoji: habit.emoji,
        color: habit.color,
        total_days: totalDays,
        completed_days: completedDays,
        completion_rate: habitCompletionRate,
        current_streak: currentStreak
      };
    });

    // Generate heatmap data (for calendar view)
    const heatmapData = generateHeatmapData(completionsData, targetHabits, fromDate, today);

    return c.json({
      success: true,
      stats: {
        overall: {
          total_habits: targetHabits.length,
          completion_rate: completionRate,
          total_days: getDaysBetweenDates(fromDate, today),
          completed_days: actualCompletions
        },
        habits: habitStats,
        heatmap: heatmapData,
        period,
        from: fromDate,
        to: today
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return c.json({ error: 'Failed to fetch stats' }, 500);
  }
});

// Helper functions
function getDaysBetweenDates(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

function calculateCurrentStreak(habitId: number, completions: any[], currentDate: string): number {
  const habitCompletions = completions
    .filter(c => c.habit_id === habitId)
    .sort((a, b) => b.date.localeCompare(a.date)); // Sort by date desc

  let streak = 0;
  let checkDate = new Date(currentDate);

  for (let i = 0; i < habitCompletions.length; i++) {
    const dateStr = checkDate.toISOString().split('T')[0];
    const completion = habitCompletions.find(c => c.date === dateStr);
    
    if (completion && completion.completed) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (completion && !completion.completed) {
      // If explicitly marked as not completed, break streak
      break;
    } else {
      // No record for this date, could be a break or could be before habit creation
      // For now, let's break the streak
      break;
    }
  }

  return streak;
}

function generateHeatmapData(completions: any[], habits: any[], fromDate: string, toDate: string) {
  const heatmapData = [];
  const start = new Date(fromDate);
  const end = new Date(toDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const dayCompletions = completions.filter(c => c.date === dateStr);
    const totalHabits = habits.length;
    const completedHabits = dayCompletions.filter(c => c.completed).length;
    const completionRate = totalHabits > 0 ? Math.round((completedHabits / totalHabits) * 100) : 0;

    heatmapData.push({
      date: dateStr,
      total_habits: totalHabits,
      completed_habits: completedHabits,
      completion_rate: completionRate,
      level: getHeatmapLevel(completionRate)
    });
  }

  return heatmapData;
}

function getHeatmapLevel(completionRate: number): number {
  if (completionRate === 0) return 0;
  if (completionRate <= 25) return 1;
  if (completionRate <= 50) return 2;
  if (completionRate <= 75) return 3;
  return 4;
}

export default stats;