import { useState, useEffect } from 'react';
import { apiClient, HabitWithStats, User } from '@/api/client';
import { twa } from '@/utils/telegram';

export interface UseHabitsReturn {
  habits: HabitWithStats[];
  user: User | null;
  currentDate: string;
  loading: boolean;
  error: string | null;
  // Actions
  setCurrentDate: (date: string) => void;
  toggleHabitCompletion: (habitId: number) => Promise<void>;
  createHabit: (habitData: { title: string; emoji?: string; color?: string }) => Promise<void>;
  updateHabit: (id: number, updates: Partial<HabitWithStats>) => Promise<void>;
  deleteHabit: (id: number) => Promise<void>;
  reorderHabits: (habitIds: number[]) => Promise<void>;
  refreshHabits: () => Promise<void>;
  navigateDate: (direction: 'prev' | 'next') => void;
}

export const useHabits = (): UseHabitsReturn => {
  const [habits, setHabits] = useState<HabitWithStats[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [currentDate, setCurrentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize and authenticate
  useEffect(() => {
    const initializeApp = async () => {
      try {
        setLoading(true);
        setError(null);

        // Authenticate user
        const authResponse = await apiClient.auth();
        setUser(authResponse.user);

        // Load habits for current date
        await loadHabits(currentDate);
      } catch (err) {
        console.error('Failed to initialize app:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize app');
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Load habits when date changes
  useEffect(() => {
    if (user) {
      loadHabits(currentDate);
    }
  }, [currentDate, user]);

  const loadHabits = async (date: string) => {
    try {
      setError(null);
      const response = await apiClient.getHabits(date);
      setHabits(response.habits);
    } catch (err) {
      console.error('Failed to load habits:', err);
      setError(err instanceof Error ? err.message : 'Failed to load habits');
    }
  };

  const refreshHabits = async () => {
    await loadHabits(currentDate);
  };

  const toggleHabitCompletion = async (habitId: number) => {
    try {
      // Optimistic update
      const habit = habits.find(h => h.id === habitId);
      if (!habit) return;

      const newCompletedState = !habit.completed_today;
      setHabits(prev => prev.map(h => 
        h.id === habitId 
          ? { 
              ...h, 
              completed_today: newCompletedState,
              current_streak: newCompletedState ? h.current_streak + 1 : Math.max(0, h.current_streak - 1)
            }
          : h
      ));

      // Haptic feedback
      if (newCompletedState) {
        twa.notificationOccurred('success');
      } else {
        twa.impactOccurred('light');
      }

      // API call
      await apiClient.toggleCompletion(habitId, currentDate);

      // Refresh to get accurate data
      await refreshHabits();
    } catch (err) {
      console.error('Failed to toggle habit completion:', err);
      // Revert optimistic update
      await refreshHabits();
      twa.notificationOccurred('error');
      setError(err instanceof Error ? err.message : 'Failed to update habit');
    }
  };

  const createHabit = async (habitData: { title: string; emoji?: string; color?: string }) => {
    try {
      setError(null);
      await apiClient.createHabit(habitData);
      await refreshHabits();
      twa.notificationOccurred('success');
    } catch (err) {
      console.error('Failed to create habit:', err);
      setError(err instanceof Error ? err.message : 'Failed to create habit');
      twa.notificationOccurred('error');
    }
  };

  const updateHabit = async (id: number, updates: Partial<HabitWithStats>) => {
    try {
      setError(null);
      await apiClient.updateHabit(id, updates);
      await refreshHabits();
      twa.notificationOccurred('success');
    } catch (err) {
      console.error('Failed to update habit:', err);
      setError(err instanceof Error ? err.message : 'Failed to update habit');
      twa.notificationOccurred('error');
    }
  };

  const deleteHabit = async (id: number) => {
    try {
      setError(null);
      
      // Show confirmation
      const confirmed = await twa.showConfirm('Удалить эту привычку? Все данные будут потеряны.');
      if (!confirmed) return;

      await apiClient.deleteHabit(id);
      await refreshHabits();
      twa.notificationOccurred('success');
    } catch (err) {
      console.error('Failed to delete habit:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete habit');
      twa.notificationOccurred('error');
    }
  };

  const reorderHabits = async (habitIds: number[]) => {
    try {
      setError(null);
      
      // Optimistic update
      const reorderedHabits = habitIds.map(id => habits.find(h => h.id === id)!).filter(Boolean);
      setHabits(reorderedHabits);

      await apiClient.reorderHabits(habitIds);
      twa.selectionChanged();
    } catch (err) {
      console.error('Failed to reorder habits:', err);
      setError(err instanceof Error ? err.message : 'Failed to reorder habits');
      await refreshHabits(); // Revert
      twa.notificationOccurred('error');
    }
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const current = new Date(currentDate);
    const newDate = new Date(current);
    
    if (direction === 'prev') {
      newDate.setDate(current.getDate() - 1);
    } else {
      newDate.setDate(current.getDate() + 1);
    }
    
    setCurrentDate(newDate.toISOString().split('T')[0]);
    twa.selectionChanged();
  };

  return {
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
    reorderHabits,
    refreshHabits,
    navigateDate,
  };
};