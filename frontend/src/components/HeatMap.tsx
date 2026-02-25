import React from 'react';
import { format, startOfWeek, addDays, eachDayOfInterval, startOfMonth, endOfMonth } from 'date-fns';
import { ru } from 'date-fns/locale';
import clsx from 'clsx';

interface HeatMapData {
  date: string;
  total_habits: number;
  completed_habits: number;
  completion_rate: number;
  level: number; // 0-4
}

interface HeatMapProps {
  data: HeatMapData[];
  period: 'week' | 'month' | 'year';
  onDateClick?: (date: string) => void;
}

const HeatMap: React.FC<HeatMapProps> = ({ data, period, onDateClick }) => {
  const today = new Date();
  
  const getLevelColor = (level: number): string => {
    switch (level) {
      case 0: return 'var(--tg-theme-secondary-bg-color)';
      case 1: return '#0e4429';
      case 2: return '#006d32';
      case 3: return '#26a641';
      case 4: return '#39d353';
      default: return 'var(--tg-theme-secondary-bg-color)';
    }
  };

  const getDataForDate = (date: Date): HeatMapData | null => {
    const dateStr = date.toISOString().split('T')[0];
    return data.find(d => d.date === dateStr) || null;
  };

  const renderWeekView = () => {
    const startDate = startOfWeek(today, { weekStartsOn: 1 }); // Start from Monday
    const days = Array.from({ length: 7 }, (_, i) => addDays(startDate, i));

    return (
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-[var(--tg-theme-text-color)]">
          Активность за неделю
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {days.map((day) => {
            const dayData = getDataForDate(day);
            const isToday = day.toDateString() === today.toDateString();
            
            return (
              <div key={day.toISOString()} className="text-center">
                <div
                  className={clsx(
                    'w-full aspect-square rounded-lg border transition-all cursor-pointer',
                    isToday && 'ring-2 ring-[var(--tg-theme-button-color)]'
                  )}
                  style={{
                    backgroundColor: getLevelColor(dayData?.level || 0),
                  }}
                  onClick={() => onDateClick?.(day.toISOString().split('T')[0])}
                  title={`${format(day, 'd MMMM', { locale: ru })}: ${dayData?.completed_habits || 0}/${dayData?.total_habits || 0} (${dayData?.completion_rate || 0}%)`}
                />
                <div className="text-xs text-[var(--tg-theme-hint-color)] mt-1">
                  {format(day, 'EEE', { locale: ru })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMonthView = () => {
    const startDate = startOfMonth(today);
    const endDate = endOfMonth(today);
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    // Group days by weeks
    const weeks: Date[][] = [];
    let currentWeek: Date[] = [];

    days.forEach((day) => {
      if (currentWeek.length === 0) {
        // Start new week, fill empty days at the beginning
        const weekStart = startOfWeek(day, { weekStartsOn: 1 });
        for (let i = 0; i < 7; i++) {
          const date = addDays(weekStart, i);
          currentWeek.push(date);
          if (date.getTime() === day.getTime()) break;
        }
      }

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [day];
      } else if (!currentWeek.some(d => d.getTime() === day.getTime())) {
        currentWeek.push(day);
      }
    });

    // Add last week if not empty
    if (currentWeek.length > 0) {
      // Fill remaining days of the week
      while (currentWeek.length < 7) {
        currentWeek.push(addDays(currentWeek[currentWeek.length - 1], 1));
      }
      weeks.push(currentWeek);
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[var(--tg-theme-text-color)]">
            {format(today, 'LLLL yyyy', { locale: ru })}
          </h3>
          <div className="flex items-center gap-2 text-xs text-[var(--tg-theme-hint-color)]">
            <span>Меньше</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: getLevelColor(level) }}
              />
            ))}
            <span>Больше</span>
          </div>
        </div>

        <div className="space-y-1">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="grid grid-cols-7 gap-1">
              {week.map((day, dayIndex) => {
                const dayData = getDataForDate(day);
                const isCurrentMonth = day.getMonth() === today.getMonth();
                const isToday = day.toDateString() === today.toDateString();
                const isFuture = day > today;

                return (
                  <div
                    key={dayIndex}
                    className={clsx(
                      'w-8 h-8 rounded-sm transition-all cursor-pointer',
                      !isCurrentMonth && 'opacity-30',
                      isToday && 'ring-2 ring-[var(--tg-theme-button-color)]',
                      isFuture && 'opacity-50 cursor-not-allowed'
                    )}
                    style={{
                      backgroundColor: isCurrentMonth && !isFuture
                        ? getLevelColor(dayData?.level || 0)
                        : 'var(--tg-theme-secondary-bg-color)',
                    }}
                    onClick={() => {
                      if (isCurrentMonth && !isFuture) {
                        onDateClick?.(day.toISOString().split('T')[0]);
                      }
                    }}
                    title={
                      isCurrentMonth && !isFuture
                        ? `${format(day, 'd MMMM', { locale: ru })}: ${dayData?.completed_habits || 0}/${dayData?.total_habits || 0} (${dayData?.completion_rate || 0}%)`
                        : undefined
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderYearView = () => {
    // For year view, we'd show a more compressed version
    // For now, let's show the same as month
    return renderMonthView();
  };

  return (
    <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4">
      {period === 'week' && renderWeekView()}
      {period === 'month' && renderMonthView()}
      {period === 'year' && renderYearView()}
    </div>
  );
};

export default HeatMap;