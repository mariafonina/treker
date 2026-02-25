import { useState, useEffect } from 'react';
import { apiClient, Stats } from '@/api/client';

export interface UseStatsReturn {
  stats: Stats | null;
  loading: boolean;
  error: string | null;
  period: 'week' | 'month' | 'year';
  setPeriod: (period: 'week' | 'month' | 'year') => void;
  refreshStats: () => Promise<void>;
}

export const useStats = (habitId?: number): UseStatsReturn => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.getStats(period, habitId);
      setStats(response.stats);
    } catch (err) {
      console.error('Failed to load stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [period, habitId]);

  const refreshStats = async () => {
    await loadStats();
  };

  return {
    stats,
    loading,
    error,
    period,
    setPeriod,
    refreshStats,
  };
};