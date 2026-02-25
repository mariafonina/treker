import React from 'react';
import { BarChart3, TrendingUp, Target, Flame } from 'lucide-react';
import { useStats } from '@/hooks/useStats';
import { useHabits } from '@/hooks/useHabits';
import HeatMap from '@/components/HeatMap';
import clsx from 'clsx';

const StatsPage: React.FC = () => {
  const { stats, loading, error, period, setPeriod } = useStats();
  const { setCurrentDate } = useHabits();

  const handleDateClick = (date: string) => {
    setCurrentDate(date);
    // Navigate to today page would require router context
    // For now, just set the date
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[var(--tg-theme-button-color)] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[var(--tg-theme-hint-color)]">Загрузка статистики...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="text-center bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-6 max-w-sm">
          <div className="text-4xl mb-4">📊</div>
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)] mb-2">
            Статистика недоступна
          </h2>
          <p className="text-[var(--tg-theme-hint-color)]">{error}</p>
        </div>
      </div>
    );
  }

  const periodLabels = {
    week: 'За неделю',
    month: 'За месяц',
    year: 'За год',
  };

  return (
    <div className="pb-20 px-4 pt-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--tg-theme-text-color)] mb-2">
          📊 Статистика
        </h1>
        <p className="text-[var(--tg-theme-hint-color)]">
          Анализ твоих привычек и прогресса
        </p>
      </div>

      {/* Period Selector */}
      <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-6">
        <div className="flex gap-2">
          {(['week', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={clsx(
                'flex-1 py-2 px-4 rounded-xl text-sm font-medium transition-all',
                period === p
                  ? 'bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)]'
                  : 'text-[var(--tg-theme-text-color)] hover:bg-[var(--tg-theme-secondary-bg-color)]'
              )}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Overall Stats */}
      <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-6">
        <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)] mb-4">
          Общая статистика
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="flex items-center justify-center w-12 h-12 bg-blue-500/20 rounded-full mx-auto mb-2">
              <Target className="w-6 h-6 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-[var(--tg-theme-text-color)]">
              {stats.overall.total_habits}
            </div>
            <div className="text-sm text-[var(--tg-theme-hint-color)]">
              Привычек
            </div>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center w-12 h-12 bg-green-500/20 rounded-full mx-auto mb-2">
              <TrendingUp className="w-6 h-6 text-green-500" />
            </div>
            <div className="text-2xl font-bold text-[var(--tg-theme-text-color)]">
              {stats.overall.completion_rate}%
            </div>
            <div className="text-sm text-[var(--tg-theme-hint-color)]">
              Выполнено
            </div>
          </div>
        </div>
        
        <div className="mt-4 p-4 bg-[var(--tg-theme-secondary-bg-color)] rounded-xl">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-[var(--tg-theme-hint-color)]">
              Прогресс {periodLabels[period].toLowerCase()}
            </span>
            <span className="text-sm font-medium text-[var(--tg-theme-text-color)]">
              {stats.overall.completed_days}/{stats.overall.total_days}
            </span>
          </div>
          <div className="w-full bg-[var(--tg-theme-bg-color)] rounded-full h-2">
            <div
              className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full transition-all duration-500"
              style={{ width: `${stats.overall.completion_rate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Heat Map */}
      <div className="mb-6">
        <HeatMap
          data={stats.heatmap}
          period={period}
          onDateClick={handleDateClick}
        />
      </div>

      {/* Per-Habit Stats */}
      {stats.habits.length > 0 && (
        <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)] mb-4">
            По привычкам
          </h2>
          <div className="space-y-4">
            {stats.habits.map((habit) => (
              <div key={habit.habit_id} className="p-4 bg-[var(--tg-theme-secondary-bg-color)] rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{habit.emoji}</span>
                    <span className="font-medium text-[var(--tg-theme-text-color)]">
                      {habit.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {habit.current_streak > 0 && (
                      <div className="flex items-center gap-1 px-2 py-1 bg-orange-500/20 rounded-full">
                        <Flame className="w-4 h-4 text-orange-500" />
                        <span className="text-sm font-medium text-orange-500">
                          {habit.current_streak}
                        </span>
                      </div>
                    )}
                    <div className="text-lg font-bold text-[var(--tg-theme-text-color)]">
                      {habit.completion_rate}%
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4 text-center text-sm mb-3">
                  <div>
                    <div className="text-[var(--tg-theme-text-color)] font-medium">
                      {habit.completed_days}
                    </div>
                    <div className="text-[var(--tg-theme-hint-color)]">
                      Выполнено
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--tg-theme-text-color)] font-medium">
                      {habit.total_days - habit.completed_days}
                    </div>
                    <div className="text-[var(--tg-theme-hint-color)]">
                      Пропущено
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--tg-theme-text-color)] font-medium">
                      {habit.current_streak}
                    </div>
                    <div className="text-[var(--tg-theme-hint-color)]">
                      Стрик
                    </div>
                  </div>
                </div>
                
                <div className="w-full bg-[var(--tg-theme-bg-color)] rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${habit.completion_rate}%`,
                      backgroundColor: habit.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StatsPage;