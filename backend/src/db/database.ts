import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join } from 'path';

export interface User {
  id: number;
  telegram_id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code: string;
  timezone: string;
  reminder_morning: string;
  reminder_evening: string;
  reminder_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: number;
  user_id: number;
  title: string;
  emoji: string;
  color: string;
  frequency_type: string;
  frequency_value: number;
  freeze_allowed: boolean;
  sort_order: number;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Completion {
  id: number;
  habit_id: number;
  date: string;
  completed: boolean;
  created_at: string;
}

export interface HabitWithStats extends Habit {
  current_streak: number;
  completed_today: boolean;
  completion_rate_week: number;
  completion_rate_month: number;
}

class DatabaseManager {
  private db: Database.Database;

  constructor(dbPath: string = './habits.db') {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.setup();
  }

  private setup() {
    const schemaSQL = readFileSync(join(__dirname, 'schema.sql'), 'utf-8');
    this.db.exec(schemaSQL);
  }

  // User methods
  createUser(telegramUser: any): User {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO users (telegram_id, first_name, last_name, username, language_code)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      telegramUser.id,
      telegramUser.first_name,
      telegramUser.last_name || null,
      telegramUser.username || null,
      telegramUser.language_code || 'en'
    );

    return this.getUserByTelegramId(telegramUser.id)!;
  }

  getUserByTelegramId(telegramId: number): User | null {
    const stmt = this.db.prepare('SELECT * FROM users WHERE telegram_id = ?');
    return stmt.get(telegramId) as User | null;
  }

  updateUserSettings(userId: number, settings: Partial<User>): void {
    const fields = Object.keys(settings).filter(key => key !== 'id').join(' = ?, ') + ' = ?';
    const values = Object.keys(settings).filter(key => key !== 'id').map(key => (settings as any)[key]);
    
    const stmt = this.db.prepare(`UPDATE users SET ${fields} WHERE id = ?`);
    stmt.run(...values, userId);
  }

  // Habit methods
  getHabits(userId: number, includeArchived: boolean = false): Habit[] {
    const stmt = this.db.prepare(`
      SELECT * FROM habits 
      WHERE user_id = ? AND archived = ?
      ORDER BY sort_order, created_at
    `);
    return stmt.all(userId, includeArchived ? 1 : 0) as Habit[];
  }

  getHabitsWithStats(userId: number, date: string = new Date().toISOString().split('T')[0]): HabitWithStats[] {
    const stmt = this.db.prepare(`
      SELECT 
        h.*,
        COALESCE(c.completed, 0) as completed_today,
        COALESCE(streak.current_streak, 0) as current_streak,
        COALESCE(week_stats.completion_rate, 0) as completion_rate_week,
        COALESCE(month_stats.completion_rate, 0) as completion_rate_month
      FROM habits h
      LEFT JOIN completions c ON h.id = c.habit_id AND c.date = ?
      LEFT JOIN (
        SELECT 
          habit_id,
          COUNT(*) as current_streak
        FROM (
          SELECT 
            habit_id,
            date,
            completed,
            ROW_NUMBER() OVER (PARTITION BY habit_id ORDER BY date DESC) as rn
          FROM completions
          WHERE completed = 1
        ) streak_data
        WHERE rn = 1 OR (
          SELECT COUNT(*) 
          FROM completions c2 
          WHERE c2.habit_id = streak_data.habit_id 
          AND c2.date > streak_data.date 
          AND c2.completed = 0
        ) = 0
        GROUP BY habit_id
      ) streak ON h.id = streak.habit_id
      LEFT JOIN (
        SELECT 
          habit_id,
          ROUND(AVG(completed) * 100, 1) as completion_rate
        FROM completions
        WHERE date >= date(?, '-7 days')
        GROUP BY habit_id
      ) week_stats ON h.id = week_stats.habit_id
      LEFT JOIN (
        SELECT 
          habit_id,
          ROUND(AVG(completed) * 100, 1) as completion_rate
        FROM completions
        WHERE date >= date(?, '-30 days')
        GROUP BY habit_id
      ) month_stats ON h.id = month_stats.habit_id
      WHERE h.user_id = ? AND h.archived = 0
      ORDER BY h.sort_order, h.created_at
    `);
    return stmt.all(date, date, date, userId) as HabitWithStats[];
  }

  createHabit(habit: Omit<Habit, 'id' | 'created_at' | 'updated_at'>): Habit {
    const stmt = this.db.prepare(`
      INSERT INTO habits (user_id, title, emoji, color, frequency_type, frequency_value, freeze_allowed, sort_order, archived)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      habit.user_id,
      habit.title,
      habit.emoji,
      habit.color,
      habit.frequency_type,
      habit.frequency_value,
      habit.freeze_allowed,
      habit.sort_order,
      habit.archived
    );

    return this.getHabit(result.lastInsertRowid as number)!;
  }

  getHabit(id: number): Habit | null {
    const stmt = this.db.prepare('SELECT * FROM habits WHERE id = ?');
    return stmt.get(id) as Habit | null;
  }

  updateHabit(id: number, updates: Partial<Habit>): void {
    const fields = Object.keys(updates).filter(key => key !== 'id').join(' = ?, ') + ' = ?';
    const values = Object.keys(updates).filter(key => key !== 'id').map(key => (updates as any)[key]);
    
    const stmt = this.db.prepare(`UPDATE habits SET ${fields} WHERE id = ?`);
    stmt.run(...values, id);
  }

  deleteHabit(id: number): void {
    const stmt = this.db.prepare('DELETE FROM habits WHERE id = ?');
    stmt.run(id);
  }

  reorderHabits(habitIds: number[]): void {
    const stmt = this.db.prepare('UPDATE habits SET sort_order = ? WHERE id = ?');
    
    const updateMany = this.db.transaction((habits: Array<{id: number, order: number}>) => {
      for (const habit of habits) {
        stmt.run(habit.order, habit.id);
      }
    });

    updateMany(habitIds.map((id, index) => ({ id, order: index })));
  }

  // Completion methods
  toggleCompletion(habitId: number, date: string): boolean {
    const existing = this.db.prepare('SELECT * FROM completions WHERE habit_id = ? AND date = ?').get(habitId, date) as any;
    
    if (existing) {
      const stmt = this.db.prepare('UPDATE completions SET completed = ? WHERE habit_id = ? AND date = ?');
      const newState = !existing.completed;
      stmt.run(newState, habitId, date);
      return newState;
    } else {
      const stmt = this.db.prepare('INSERT INTO completions (habit_id, date, completed) VALUES (?, ?, ?)');
      stmt.run(habitId, date, 1);
      return true;
    }
  }

  getCompletions(habitIds: number[], fromDate: string, toDate: string): Completion[] {
    const placeholders = habitIds.map(() => '?').join(',');
    const stmt = this.db.prepare(`
      SELECT * FROM completions 
      WHERE habit_id IN (${placeholders}) AND date BETWEEN ? AND ?
      ORDER BY date
    `);
    return stmt.all(...habitIds, fromDate, toDate) as Completion[];
  }

  getHabitStats(habitId: number): { 
    total_days: number; 
    completed_days: number; 
    current_streak: number; 
    best_streak: number; 
  } {
    const stmt = this.db.prepare(`
      SELECT 
        COUNT(*) as total_days,
        SUM(completed) as completed_days,
        -- Current streak calculation would need more complex logic
        0 as current_streak,
        0 as best_streak
      FROM completions 
      WHERE habit_id = ?
    `);
    
    const result = stmt.get(habitId) as any;
    return {
      total_days: result.total_days,
      completed_days: result.completed_days,
      current_streak: 0, // TODO: Implement streak calculation
      best_streak: 0
    };
  }

  // Default habits for new users
  createDefaultHabits(userId: number): void {
    const defaultHabits = [
      { title: 'Выпить 8 стаканов воды', emoji: '💧', color: '#007AFF', sort_order: 0 },
      { title: 'Заниматься спортом', emoji: '🏃‍♂️', color: '#FF3B30', sort_order: 1 },
      { title: 'Медитировать', emoji: '🧘‍♀️', color: '#AF52DE', sort_order: 2 },
      { title: 'Читать книги', emoji: '📚', color: '#FF9500', sort_order: 3 },
      { title: 'Спать 8 часов', emoji: '😴', color: '#5856D6', sort_order: 4 }
    ];

    const stmt = this.db.prepare(`
      INSERT INTO habits (user_id, title, emoji, color, frequency_type, frequency_value, freeze_allowed, sort_order, archived)
      VALUES (?, ?, ?, ?, 'daily', 1, 0, ?, 0)
    `);

    for (const habit of defaultHabits) {
      stmt.run(userId, habit.title, habit.emoji, habit.color, habit.sort_order);
    }
  }

  close(): void {
    this.db.close();
  }
}

export default DatabaseManager;