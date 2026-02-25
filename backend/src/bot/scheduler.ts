import DatabaseManager from '../db/database';
import HabitBot from './bot';

export class ReminderScheduler {
  private db: DatabaseManager;
  private bot: HabitBot;
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(bot: HabitBot) {
    this.db = new DatabaseManager();
    this.bot = bot;
  }

  start() {
    if (this.isRunning) {
      console.log('⚠️ Scheduler is already running');
      return;
    }

    console.log('⏰ Starting reminder scheduler...');
    this.isRunning = true;
    
    // Check every minute for reminders
    this.intervalId = setInterval(() => {
      this.checkReminders();
    }, 60 * 1000); // 60 seconds

    console.log('✅ Reminder scheduler started');
  }

  stop() {
    if (!this.isRunning) return;

    console.log('🛑 Stopping reminder scheduler...');
    this.isRunning = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    console.log('✅ Reminder scheduler stopped');
  }

  private async checkReminders() {
    try {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
      
      // Skip weekends for some users (can be configured later)
      // For now, send reminders every day

      console.log(`🕐 Checking reminders at ${currentTime}...`);

      // Get all users with reminders enabled
      const users = this.getAllUsersWithReminders();

      for (const user of users) {
        try {
          // Check morning reminder
          if (user.reminder_morning === currentTime) {
            console.log(`🌅 Sending morning reminder to ${user.first_name} (${user.telegram_id})`);
            await this.bot.sendMorningReminder(user.telegram_id);
          }

          // Check evening reminder
          if (user.reminder_evening === currentTime) {
            console.log(`🌙 Sending evening reminder to ${user.first_name} (${user.telegram_id})`);
            await this.bot.sendEveningReminder(user.telegram_id);
          }
        } catch (error) {
          console.error(`❌ Failed to send reminder to user ${user.telegram_id}:`, error);
        }
      }
    } catch (error) {
      console.error('❌ Error in reminder scheduler:', error);
    }
  }

  private getAllUsersWithReminders(): Array<{telegram_id: number; first_name: string; reminder_morning: string | null; reminder_evening: string | null}> {
    const stmt = (this.db as any).db.prepare(`
      SELECT telegram_id, first_name, reminder_morning, reminder_evening 
      FROM users 
      WHERE reminder_morning IS NOT NULL OR reminder_evening IS NOT NULL
    `);
    return stmt.all() as any[];
  }

  // Manual trigger for testing
  async testMorningReminder(telegramId: number) {
    console.log(`🧪 Sending test morning reminder to ${telegramId}`);
    await this.bot.sendMorningReminder(telegramId);
  }

  async testEveningReminder(telegramId: number) {
    console.log(`🧪 Sending test evening reminder to ${telegramId}`);
    await this.bot.sendEveningReminder(telegramId);
  }
}

export default ReminderScheduler;