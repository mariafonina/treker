import { getInitDataForAPI } from '@/utils/telegram';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface User {
  id: number;
  telegram_id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code: string;
  timezone: string;
  reminder_morning: string;
  reminder_evening: string;
  reminder_enabled: boolean;
}

export interface Habit {
  id: number;
  user_id: number;
  title: string;
  emoji: string;
  color: string;
  frequency_type: string;
  frequency_value: number;
  freeze_allowed: boolean;
  sort_order: number;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface HabitWithStats extends Habit {
  current_streak: number;
  completed_today: boolean;
  completion_rate_week: number;
  completion_rate_month: number;
}

export interface Completion {
  id: number;
  habit_id: number;
  date: string;
  completed: boolean;
  created_at: string;
}

export interface Stats {
  overall: {
    total_habits: number;
    completion_rate: number;
    total_days: number;
    completed_days: number;
  };
  habits: Array<{
    habit_id: number;
    title: string;
    emoji: string;
    color: string;
    total_days: number;
    completed_days: number;
    completion_rate: number;
    current_streak: number;
  }>;
  heatmap: Array<{
    date: string;
    total_habits: number;
    completed_habits: number;
    completion_rate: number;
    level: number;
  }>;
  period: string;
  from: string;
  to: string;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const initData = getInitDataForAPI();
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${initData}`,
      ...options.headers,
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Auth
  async auth(): Promise<{ success: boolean; user: User }> {
    const initData = getInitDataForAPI();
    return this.request('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ initData }),
    });
  }

  // Habits
  async getHabits(date?: string): Promise<{ success: boolean; habits: HabitWithStats[]; date: string }> {
    const params = date ? `?date=${date}` : '';
    return this.request(`/api/habits${params}`);
  }

  async createHabit(habitData: {
    title: string;
    emoji?: string;
    color?: string;
    frequency_type?: string;
    frequency_value?: number;
    freeze_allowed?: boolean;
  }): Promise<{ success: boolean; habit: Habit }> {
    return this.request('/api/habits', {
      method: 'POST',
      body: JSON.stringify(habitData),
    });
  }

  async updateHabit(id: number, updates: Partial<Habit>): Promise<{ success: boolean; habit: Habit }> {
    return this.request(`/api/habits/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteHabit(id: number): Promise<{ success: boolean; message: string }> {
    return this.request(`/api/habits/${id}`, {
      method: 'DELETE',
    });
  }

  async reorderHabits(habitIds: number[]): Promise<{ success: boolean; message: string }> {
    return this.request('/api/habits/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ habitIds }),
    });
  }

  // Completions
  async getCompletions(from: string, to: string): Promise<{
    success: boolean;
    completions: Completion[];
    habits: Habit[];
    from: string;
    to: string;
  }> {
    return this.request(`/api/completions?from=${from}&to=${to}`);
  }

  async toggleCompletion(habitId: number, date: string): Promise<{
    success: boolean;
    habit_id: number;
    date: string;
    completed: boolean;
    message: string;
  }> {
    return this.request('/api/completions', {
      method: 'POST',
      body: JSON.stringify({ habit_id: habitId, date }),
    });
  }

  // Stats
  async getStats(period: 'week' | 'month' | 'year' = 'month', habitId?: number): Promise<{ success: boolean; stats: Stats }> {
    const params = new URLSearchParams({ period });
    if (habitId) params.append('habit_id', habitId.toString());
    
    return this.request(`/api/stats?${params}`);
  }

  // Settings
  async getSettings(): Promise<{
    success: boolean;
    settings: {
      timezone: string;
      reminder_morning: string;
      reminder_evening: string;
      reminder_enabled: boolean;
      language_code: string;
    };
  }> {
    return this.request('/api/settings');
  }

  async updateSettings(settings: {
    timezone?: string;
    reminder_morning?: string;
    reminder_evening?: string;
    reminder_enabled?: boolean;
    language_code?: string;
  }): Promise<{
    success: boolean;
    settings: any;
    message: string;
  }> {
    return this.request('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  }
}

export const apiClient = new ApiClient();
export default apiClient;