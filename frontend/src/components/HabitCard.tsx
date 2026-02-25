import React from 'react';
import { HabitWithStats } from '@/api/client';
import { twa } from '@/utils/telegram';
import { MoreHorizontal, Trash2, Edit } from 'lucide-react';
import clsx from 'clsx';

interface HabitCardProps {
  habit: HabitWithStats;
  onToggle: (habitId: number) => void;
  onEdit?: (habit: HabitWithStats) => void;
  onDelete?: (habitId: number) => void;
  isToday?: boolean;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  onToggle,
  onEdit,
  onDelete,
  isToday = true
}) => {
  const [showActions, setShowActions] = React.useState(false);

  const handleToggle = () => {
    if (!isToday) {
      twa.showAlert('Можно отмечать только привычки на сегодня');
      return;
    }
    onToggle(habit.id);
  };

  const handleEdit = () => {
    setShowActions(false);
    onEdit?.(habit);
  };

  const handleDelete = () => {
    setShowActions(false);
    onDelete?.(habit.id);
  };

  return (
    <div
      className={clsx(
        'relative bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 transition-all duration-200',
        habit.completed_today ? 'opacity-80 scale-[0.98]' : 'opacity-100 scale-100'
      )}
      style={{ borderLeft: `4px solid ${habit.color}` }}
    >
      <div className="flex items-center justify-between">
        {/* Left side: Checkbox, emoji, title, streak */}
        <div className="flex items-center flex-1 min-w-0">
          <button
            onClick={handleToggle}
            className={clsx(
              'flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center mr-3 transition-all duration-200',
              habit.completed_today
                ? 'bg-green-500 border-green-500 text-white scale-110'
                : 'border-gray-400 hover:border-gray-300 active:scale-95',
              !isToday && 'opacity-50 cursor-not-allowed'
            )}
            disabled={!isToday}
          >
            {habit.completed_today && (
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </button>

          <div className="flex items-center min-w-0 flex-1">
            <span className="text-2xl mr-3 flex-shrink-0">{habit.emoji}</span>
            <div className="min-w-0 flex-1">
              <h3
                className={clsx(
                  'font-medium text-[var(--tg-theme-text-color)] truncate',
                  habit.completed_today && 'line-through text-[var(--tg-theme-hint-color)]'
                )}
              >
                {habit.title}
              </h3>
              <div className="flex items-center text-sm text-[var(--tg-theme-hint-color)] mt-1">
                {habit.current_streak > 0 && (
                  <span className="flex items-center mr-4">
                    🔥 {habit.current_streak}
                  </span>
                )}
                <span>
                  {habit.completion_rate_week}% за неделю
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right side: Actions */}
        <div className="flex items-center ml-2">
          <div className="relative">
            <button
              onClick={() => setShowActions(!showActions)}
              className="p-2 rounded-full hover:bg-[var(--tg-theme-secondary-bg-color)] transition-colors"
            >
              <MoreHorizontal className="w-5 h-5 text-[var(--tg-theme-hint-color)]" />
            </button>

            {showActions && (
              <div className="absolute right-0 top-12 bg-[var(--tg-theme-section-bg-color)] border border-[var(--tg-theme-secondary-bg-color)] rounded-lg shadow-lg py-2 min-w-[120px] z-10">
                {onEdit && (
                  <button
                    onClick={handleEdit}
                    className="w-full px-4 py-2 text-left flex items-center text-[var(--tg-theme-text-color)] hover:bg-[var(--tg-theme-secondary-bg-color)]"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Изменить
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={handleDelete}
                    className="w-full px-4 py-2 text-left flex items-center text-[var(--tg-theme-destructive-text-color)] hover:bg-[var(--tg-theme-secondary-bg-color)]"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Удалить
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress indicator */}
      <div className="mt-3">
        <div className="flex justify-between text-xs text-[var(--tg-theme-hint-color)] mb-1">
          <span>Прогресс за месяц</span>
          <span>{habit.completion_rate_month}%</span>
        </div>
        <div className="w-full bg-[var(--tg-theme-secondary-bg-color)] rounded-full h-2">
          <div
            className="h-2 rounded-full transition-all duration-300"
            style={{
              width: `${habit.completion_rate_month}%`,
              backgroundColor: habit.color,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default HabitCard;