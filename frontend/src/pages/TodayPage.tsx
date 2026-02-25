import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHabits } from '@/hooks/useHabits';
import { twa, getUserForDisplay } from '@/utils/telegram';
import HabitCard from '@/components/HabitCard';
import DateNavigator from '@/components/DateNavigator';
import AddHabitModal from '@/components/AddHabitModal';
import { HabitWithStats } from '@/api/client';

const TodayPage: React.FC = () => {
  const {
    habits,
    user,
    currentDate,
    loading,
    error,
    setCurrentDate,
    toggleHabitCompletion,
    createHabit,
    updateHabit,
    deleteHabit,
    navigateDate,
  } = useHabits();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithStats | null>(null);

  const displayUser = getUserForDisplay();
  const today = new Date().toISOString().split('T')[0];
  const isToday = currentDate === today;

  const completedHabits = habits.filter(h => h.completed_today);
  const completionRate = habits.length > 0 ? Math.round((completedHabits.length / habits.length) * 100) : 0;

  const handleAddHabit = async (habitData: { title: string; emoji: string; color: string }) => {
    await createHabit(habitData);
    setShowAddModal(false);
  };

  const handleEditHabit = (habit: HabitWithStats) => {
    setEditingHabit(habit);
    setShowAddModal(true);
  };

  const handleToggleCompletion = async (habitId: number) => {
    await toggleHabitCompletion(habitId);
  };

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[var(--tg-theme-button-color)] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[var(--tg-theme-hint-color)]">Загрузка...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="text-center bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-6 max-w-sm">
          <div className="text-4xl mb-4">😕</div>
          <h2 className="text-lg font-semibold text-[var(--tg-theme-text-color)] mb-2">
            Что-то пошло не так
          </h2>
          <p className="text-[var(--tg-theme-hint-color)] mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] rounded-lg font-medium"
          >
            Перезагрузить
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-[var(--tg-theme-bg-color)] z-10 pb-4">
        <div className="pt-4 px-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-[var(--tg-theme-text-color)]">
                Привет, {displayUser?.first_name || user?.first_name || 'Пользователь'}! 👋
              </h1>
              <p className="text-[var(--tg-theme-hint-color)]">
                {isToday ? 'Твои привычки на сегодня' : 'История привычек'}
              </p>
            </div>
          </div>

          <DateNavigator
            currentDate={currentDate}
            onDateChange={setCurrentDate}
            onNavigate={navigateDate}
          />

          {/* Progress Summary */}
          {habits.length > 0 && (
            <div className="bg-[var(--tg-theme-section-bg-color)] rounded-2xl p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[var(--tg-theme-text-color)] font-medium">
                  Прогресс дня
                </span>
                <span className="text-[var(--tg-theme-button-color)] font-bold">
                  {completedHabits.length}/{habits.length}
                </span>
              </div>
              <div className="w-full bg-[var(--tg-theme-secondary-bg-color)] rounded-full h-3 mb-2">
                <div
                  className="bg-gradient-to-r from-green-500 to-green-400 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <div className="flex justify-between text-sm text-[var(--tg-theme-hint-color)]">
                <span>{completionRate}% выполнено</span>
                {completionRate === 100 && (
                  <span className="text-green-500 font-medium">🎉 Отлично!</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Habits List */}
      <div className="px-4">
        {habits.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-xl font-semibold text-[var(--tg-theme-text-color)] mb-2">
              Нет привычек
            </h3>
            <p className="text-[var(--tg-theme-hint-color)] mb-6">
              Создай свою первую привычку, чтобы начать трекинг
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] rounded-xl font-medium"
            >
              Создать привычку
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onToggle={handleToggleCompletion}
                onEdit={handleEditHabit}
                onDelete={deleteHabit}
                isToday={isToday}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Add Button */}
      {isToday && (
        <button
          onClick={() => setShowAddModal(true)}
          className="fixed bottom-24 right-6 w-14 h-14 bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] rounded-full shadow-lg flex items-center justify-center z-20 hover:scale-110 transition-transform"
          style={{ boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)' }}
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Add/Edit Habit Modal */}
      <AddHabitModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingHabit(null);
        }}
        onSave={handleAddHabit}
      />
    </div>
  );
};

export default TodayPage;