import React, { useState, useEffect } from 'react';
import { Bell, User, Clock, Globe, Info } from 'lucide-react';
import { apiClient } from '@/api/client';
import { twa, getUserForDisplay } from '@/utils/telegram';
import clsx from 'clsx';

interface UserSettings {
  timezone: string;
  reminder_morning: string;
  reminder_evening: string;
  reminder_enabled: boolean;
  language_code: string;
}

const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayUser = getUserForDisplay();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getSettings();
      setSettings(response.settings);
    } catch (err) {
      console.error('Failed to load settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (updates: Partial<UserSettings>) => {
    if (!settings) return;

    try {
      setSaving(true);
      setError(null);
      
      const newSettings = { ...settings, ...updates };
      setSettings(newSettings);
      
      await apiClient.updateSettings(updates);
      twa.notificationOccurred('success');
    } catch (err) {
      console.error('Failed to update settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to update settings');
      // Revert on error
      setSettings(settings);
      twa.notificationOccurred('error');
    } finally {
      setSaving(false);
    }
  };

  const handleReminderToggle = async () => {
    if (!settings) return;
    await updateSettings({ reminder_enabled: !settings.reminder_enabled });
  };

  const handleTimeChange = async (type: 'morning' | 'evening', time: string) => {
    if (!settings) return;
    const field = type === 'morning' ? 'reminder_morning' : 'reminder_evening';
    await updateSettings({ [field]: time });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[var(--tg-theme-button-color)] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[var(--tg-theme-hint-color)]">Загрузка настроек...</p>
        </div>
      </div>
    );
  }

  if (error || !settings) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="text-center bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-6 max-w-sm">
          <div className="text-4xl mb-4">⚙️</div>
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)] mb-2">
            Ошибка настроек
          </h2>
          <p className="text-[var(--tg-theme-hint-color)] mb-4">{error}</p>
          <button
            onClick={loadSettings}
            className="px-4 py-2 bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] rounded-lg font-medium"
          >
            Перезагрузить
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20 px-4 pt-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--tg-theme-text-color)] mb-2">
          ⚙️ Настройки
        </h1>
        <p className="text-[var(--tg-theme-hint-color)]">
          Персонализируй свой опыт
        </p>
      </div>

      {/* Profile Section */}
      <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-[var(--tg-theme-button-color)] rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-[var(--tg-theme-button-text-color)]" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)]">
              {displayUser?.first_name} {displayUser?.last_name}
            </h2>
            {displayUser?.username && (
              <p className="text-[var(--tg-theme-hint-color)]">
                @{displayUser.username}
              </p>
            )}
            <p className="text-sm text-[var(--tg-theme-hint-color)]">
              Telegram ID: {displayUser?.id}
            </p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Bell className="w-6 h-6 text-[var(--tg-theme-text-color)]" />
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)]">
            Напоминания
          </h2>
        </div>

        {/* Reminder Toggle */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[var(--tg-theme-text-color)] font-medium">
              Включить напоминания
            </div>
            <div className="text-sm text-[var(--tg-theme-hint-color)]">
              Получать уведомления в боте
            </div>
          </div>
          <button
            onClick={handleReminderToggle}
            disabled={saving}
            className={clsx(
              'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
              settings.reminder_enabled
                ? 'bg-[var(--tg-theme-button-color)]'
                : 'bg-[var(--tg-theme-secondary-bg-color)]',
              saving && 'opacity-50'
            )}
          >
            <span
              className={clsx(
                'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                settings.reminder_enabled ? 'translate-x-6' : 'translate-x-1'
              )}
            />
          </button>
        </div>

        {/* Time Settings */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--tg-theme-text-color)] mb-2">
              Утреннее напоминание
            </label>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-[var(--tg-theme-hint-color)]" />
              <input
                type="time"
                value={settings.reminder_morning}
                onChange={(e) => handleTimeChange('morning', e.target.value)}
                disabled={!settings.reminder_enabled || saving}
                className={clsx(
                  'flex-1 px-4 py-2 bg-[var(--tg-theme-secondary-bg-color)] border border-[var(--tg-theme-secondary-bg-color)] rounded-lg text-[var(--tg-theme-text-color)] focus:outline-none focus:ring-2 focus:ring-[var(--tg-theme-button-color)]',
                  (!settings.reminder_enabled || saving) && 'opacity-50 cursor-not-allowed'
                )}
              />
            </div>
            <p className="text-xs text-[var(--tg-theme-hint-color)] mt-1">
              Мотивирующее сообщение на день
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--tg-theme-text-color)] mb-2">
              Вечернее напоминание
            </label>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-[var(--tg-theme-hint-color)]" />
              <input
                type="time"
                value={settings.reminder_evening}
                onChange={(e) => handleTimeChange('evening', e.target.value)}
                disabled={!settings.reminder_enabled || saving}
                className={clsx(
                  'flex-1 px-4 py-2 bg-[var(--tg-theme-secondary-bg-color)] border border-[var(--tg-theme-secondary-bg-color)] rounded-lg text-[var(--tg-theme-text-color)] focus:outline-none focus:ring-2 focus:ring-[var(--tg-theme-button-color)]',
                  (!settings.reminder_enabled || saving) && 'opacity-50 cursor-not-allowed'
                )}
              />
            </div>
            <p className="text-xs text-[var(--tg-theme-hint-color)] mt-1">
              Подведение итогов дня
            </p>
          </div>
        </div>
      </div>

      {/* System Info */}
      <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Info className="w-6 h-6 text-[var(--tg-theme-text-color)]" />
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)]">
            Информация
          </h2>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--tg-theme-hint-color)]">Язык</span>
            <span className="text-[var(--tg-theme-text-color)]">
              {settings.language_code?.toUpperCase() || 'RU'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--tg-theme-hint-color)]">Часовой пояс</span>
            <span className="text-[var(--tg-theme-text-color)]">
              {settings.timezone}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--tg-theme-hint-color)]">Платформа</span>
            <span className="text-[var(--tg-theme-text-color)]">
              {twa.getPlatform()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--tg-theme-hint-color)]">Версия WebApp</span>
            <span className="text-[var(--tg-theme-text-color)]">
              {twa.getVersion()}
            </span>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4">
        <div className="text-center">
          <div className="text-4xl mb-2">🎯</div>
          <h3 className="text-lg font-semibold text-[var(--tg-theme-text-color)] mb-1">
            Трекер привычек
          </h3>
          <p className="text-sm text-[var(--tg-theme-hint-color)] mb-4">
            Версия 1.0.0
          </p>
          <p className="text-xs text-[var(--tg-theme-hint-color)]">
            Создан с ❤️ для развития хороших привычек
          </p>
        </div>
      </div>

      {/* Save Indicator */}
      {saving && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] px-4 py-2 rounded-full text-sm font-medium z-50">
          Сохранение...
        </div>
      )}
    </div>
  );
};

export default SettingsPage;