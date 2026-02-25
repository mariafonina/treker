import { Bot, InlineKeyboard } from 'grammy';
import DatabaseManager from '../db/database';

export class HabitBot {
  private bot: Bot;
  private db: DatabaseManager;

  constructor(botToken: string) {
    this.bot = new Bot(botToken);
    this.db = new DatabaseManager();
    this.setupHandlers();
  }

  private setupHandlers() {
    // Start command
    this.bot.command('start', async (ctx) => {
      const user = ctx.from;
      if (!user) return;

      // Create or get user
      let dbUser = this.db.getUserByTelegramId(user.id);
      if (!dbUser) {
        dbUser = this.db.createUser(user);
        this.db.createDefaultHabits(dbUser.id);
      }

      const webAppUrl = process.env.WEBAPP_URL || 'https://your-app-url.com';
      const keyboard = new InlineKeyboard()
        .webApp('🚀 Открыть трекер привычек', webAppUrl);

      await ctx.reply(
        `👋 Привет, ${user.first_name}!\n\n` +
        `🎯 Добро пожаловать в трекер привычек!\n` +
        `📊 Отслеживай свои привычки каждый день\n` +
        `🔥 Собирай стрики и достигай целей\n\n` +
        `Нажми кнопку ниже, чтобы начать:`,
        { reply_markup: keyboard }
      );
    });

    // Help command
    this.bot.command('help', async (ctx) => {
      await ctx.reply(
        `📚 Помощь по трекеру привычек:\n\n` +
        `/start - Запустить приложение\n` +
        `/habits - Открыть трекер\n` +
        `/settings - Настройки напоминаний\n` +
        `/stats - Быстрая статистика\n\n` +
        `💡 Используй веб-приложение для полного функционала!`
      );
    });

    // Habits command
    this.bot.command('habits', async (ctx) => {
      const webAppUrl = process.env.WEBAPP_URL || 'https://your-app-url.com';
      const keyboard = new InlineKeyboard()
        .webApp('📱 Открыть трекер', webAppUrl);

      await ctx.reply('🎯 Открой трекер привычек:', { reply_markup: keyboard });
    });

    // Settings command
    this.bot.command('settings', async (ctx) => {
      const user = ctx.from;
      if (!user) return;

      const dbUser = this.db.getUserByTelegramId(user.id);
      if (!dbUser) {
        await ctx.reply('❌ Пользователь не найден. Используй /start для регистрации.');
        return;
      }

      const keyboard = new InlineKeyboard()
        .text(`🌅 Утром: ${dbUser.reminder_morning}`, `set_morning_${user.id}`)
        .text(`🌙 Вечером: ${dbUser.reminder_evening}`, `set_evening_${user.id}`)
        .row()
        .text(`🔔 ${dbUser.reminder_enabled ? 'Выключить' : 'Включить'} напоминания`, `toggle_reminders_${user.id}`)
        .row()
        .webApp('⚙️ Расширенные настройки', process.env.WEBAPP_URL + '/settings');

      await ctx.reply(
        `⚙️ Настройки напоминаний:\n\n` +
        `🌅 Утренние: ${dbUser.reminder_morning}\n` +
        `🌙 Вечерние: ${dbUser.reminder_evening}\n` +
        `🔔 Статус: ${dbUser.reminder_enabled ? 'Включены' : 'Выключены'}`,
        { reply_markup: keyboard }
      );
    });

    // Stats command
    this.bot.command('stats', async (ctx) => {
      const user = ctx.from;
      if (!user) return;

      const dbUser = this.db.getUserByTelegramId(user.id);
      if (!dbUser) {
        await ctx.reply('❌ Пользователь не найден. Используй /start для регистрации.');
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      const habitsWithStats = this.db.getHabitsWithStats(dbUser.id, today);

      if (habitsWithStats.length === 0) {
        await ctx.reply('📝 У тебя пока нет привычек. Создай их в веб-приложении!');
        return;
      }

      let statsText = `📊 Статистика на сегодня (${today}):\n\n`;
      let completedToday = 0;

      for (const habit of habitsWithStats) {
        const status = habit.completed_today ? '✅' : '⭕';
        const streak = habit.current_streak > 0 ? ` 🔥${habit.current_streak}` : '';
        statsText += `${status} ${habit.emoji} ${habit.title}${streak}\n`;
        if (habit.completed_today) completedToday++;
      }

      const completionRate = Math.round((completedToday / habitsWithStats.length) * 100);
      statsText += `\n📈 Выполнено: ${completedToday}/${habitsWithStats.length} (${completionRate}%)`;

      const keyboard = new InlineKeyboard()
        .webApp('📱 Открыть трекер', process.env.WEBAPP_URL || 'https://your-app-url.com');

      await ctx.reply(statsText, { reply_markup: keyboard });
    });

    // Handle callback queries for settings
    this.bot.on('callback_query:data', async (ctx) => {
      const data = ctx.callbackQuery.data;
      const user = ctx.from;
      if (!user) return;

      if (data.startsWith('toggle_reminders_')) {
        const dbUser = this.db.getUserByTelegramId(user.id);
        if (dbUser) {
          this.db.updateUserSettings(dbUser.id, { reminder_enabled: !dbUser.reminder_enabled });
          await ctx.answerCallbackQuery(`Напоминания ${!dbUser.reminder_enabled ? 'включены' : 'выключены'}`);
          
          // Refresh settings message
          const updatedUser = this.db.getUserByTelegramId(user.id);
          if (updatedUser) {
            const keyboard = new InlineKeyboard()
              .text(`🌅 Утром: ${updatedUser.reminder_morning}`, `set_morning_${user.id}`)
              .text(`🌙 Вечером: ${updatedUser.reminder_evening}`, `set_evening_${user.id}`)
              .row()
              .text(`🔔 ${updatedUser.reminder_enabled ? 'Выключить' : 'Включить'} напоминания`, `toggle_reminders_${user.id}`)
              .row()
              .webApp('⚙️ Расширенные настройки', process.env.WEBAPP_URL + '/settings');

            await ctx.editMessageText(
              `⚙️ Настройки напоминаний:\n\n` +
              `🌅 Утренние: ${updatedUser.reminder_morning}\n` +
              `🌙 Вечерние: ${updatedUser.reminder_evening}\n` +
              `🔔 Статус: ${updatedUser.reminder_enabled ? 'Включены' : 'Выключены'}`,
              { reply_markup: keyboard }
            );
          }
        }
      }
    });

    // Handle errors
    this.bot.catch((err) => {
      console.error('Bot error:', err);
    });
  }

  async sendMorningReminder(telegramId: number) {
    try {
      const dbUser = this.db.getUserByTelegramId(telegramId);
      if (!dbUser || !dbUser.reminder_enabled) return;

      const today = new Date().toISOString().split('T')[0];
      const habits = this.db.getHabitsWithStats(dbUser.id, today);
      const pendingHabits = habits.filter(h => !h.completed_today);

      if (pendingHabits.length === 0) {
        await this.bot.api.sendMessage(
          telegramId,
          `🌅 Доброе утро, ${dbUser.first_name}!\n\n✅ Все привычки на сегодня уже отмечены! Отличная работа!`,
          {
            reply_markup: new InlineKeyboard()
              .webApp('📊 Посмотреть статистику', process.env.WEBAPP_URL || 'https://your-app-url.com')
          }
        );
        return;
      }

      let message = `🌅 Доброе утро, ${dbUser.first_name}!\n\n`;
      message += `📝 На сегодня у тебя ${pendingHabits.length} привычек:\n\n`;
      
      for (const habit of pendingHabits.slice(0, 5)) { // Limit to 5 to avoid long messages
        const streak = habit.current_streak > 0 ? ` 🔥${habit.current_streak}` : '';
        message += `⭕ ${habit.emoji} ${habit.title}${streak}\n`;
      }

      if (pendingHabits.length > 5) {
        message += `\n... и ещё ${pendingHabits.length - 5}`;
      }

      message += `\n💪 Начни день с пользой!`;

      await this.bot.api.sendMessage(telegramId, message, {
        reply_markup: new InlineKeyboard()
          .webApp('🚀 Открыть трекер', process.env.WEBAPP_URL || 'https://your-app-url.com')
      });
    } catch (error) {
      console.error('Failed to send morning reminder:', error);
    }
  }

  async sendEveningReminder(telegramId: number) {
    try {
      const dbUser = this.db.getUserByTelegramId(telegramId);
      if (!dbUser || !dbUser.reminder_enabled) return;

      const today = new Date().toISOString().split('T')[0];
      const habits = this.db.getHabitsWithStats(dbUser.id, today);
      const completedHabits = habits.filter(h => h.completed_today);
      const pendingHabits = habits.filter(h => !h.completed_today);

      let message = `🌙 Добрый вечер, ${dbUser.first_name}!\n\n`;
      
      if (pendingHabits.length === 0) {
        message += `🎉 Потрясающе! Все привычки на сегодня выполнены!\n`;
        message += `✅ Завершено: ${completedHabits.length}/${habits.length}\n\n`;
        message += `🔥 Продолжай в том же духе!`;
      } else {
        message += `📊 Прогресс за сегодня:\n`;
        message += `✅ Завершено: ${completedHabits.length}/${habits.length}\n\n`;
        
        if (pendingHabits.length <= 3) {
          message += `⭕ Осталось выполнить:\n`;
          for (const habit of pendingHabits) {
            message += `${habit.emoji} ${habit.title}\n`;
          }
          message += `\n⏰ Ещё есть время!`;
        } else {
          message += `⭕ Не забудь про оставшиеся ${pendingHabits.length} привычек`;
        }
      }

      await this.bot.api.sendMessage(telegramId, message, {
        reply_markup: new InlineKeyboard()
          .webApp('📱 Открыть трекер', process.env.WEBAPP_URL || 'https://your-app-url.com')
      });
    } catch (error) {
      console.error('Failed to send evening reminder:', error);
    }
  }

  async start() {
    console.log('🤖 Starting Habit Tracker Bot...');
    await this.bot.start();
    console.log('✅ Bot started successfully');
  }

  async stop() {
    console.log('🛑 Stopping bot...');
    await this.bot.stop();
    console.log('✅ Bot stopped');
  }

  getBot() {
    return this.bot;
  }
}

export default HabitBot;