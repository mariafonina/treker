import React from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { format, isToday, isYesterday, isTomorrow } from 'date-fns';
import { ru } from 'date-fns/locale';
import clsx from 'clsx';

interface DateNavigatorProps {
  currentDate: string;
  onDateChange: (date: string) => void;
  onNavigate: (direction: 'prev' | 'next') => void;
}

const DateNavigator: React.FC<DateNavigatorProps> = ({
  currentDate,
  onDateChange,
  onNavigate,
}) => {
  const date = new Date(currentDate);
  const today = new Date();
  const isCurrentToday = isToday(date);
  const isCurrentYesterday = isYesterday(date);
  const isCurrentTomorrow = isTomorrow(date);

  const getDateLabel = () => {
    if (isCurrentToday) return 'Сегодня';
    if (isCurrentYesterday) return 'Вчера';
    if (isCurrentTomorrow) return 'Завтра';
    return format(date, 'd MMMM', { locale: ru });
  };

  const getFullDateLabel = () => {
    return format(date, 'EEEE, d MMMM yyyy', { locale: ru });
  };

  const goToToday = () => {
    const todayString = today.toISOString().split('T')[0];
    onDateChange(todayString);
  };

  // Disable future dates beyond tomorrow
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 1);
  const canGoForward = date < maxDate;

  return (
    <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => onNavigate('prev')}
          className="p-2 rounded-full hover:bg-[var(--tg-theme-secondary-bg-color)] transition-colors"
        >
          <ChevronLeft className="w-6 h-6 text-[var(--tg-theme-text-color)]" />
        </button>

        <div className="flex-1 text-center">
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)]">
            {getDateLabel()}
          </h2>
          <p className="text-sm text-[var(--tg-theme-hint-color)] capitalize">
            {getFullDateLabel()}
          </p>
        </div>

        <button
          onClick={() => onNavigate('next')}
          disabled={!canGoForward}
          className={clsx(
            'p-2 rounded-full transition-colors',
            canGoForward
              ? 'hover:bg-[var(--tg-theme-secondary-bg-color)] text-[var(--tg-theme-text-color)]'
              : 'text-[var(--tg-theme-hint-color)] cursor-not-allowed opacity-50'
          )}
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {!isCurrentToday && (
        <div className="mt-3 flex justify-center">
          <button
            onClick={goToToday}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] rounded-full text-sm font-medium hover:opacity-80 transition-opacity"
          >
            <Calendar className="w-4 h-4" />
            Вернуться к сегодня
          </button>
        </div>
      )}
    </div>
  );
};

export default DateNavigator;