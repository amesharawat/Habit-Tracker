export interface User {
  id: string;
  email: string;
  timezone: string;
  createdAt: string;
}

export interface CheckIn {
  id: string;
  habitId: string;
  localDate: string; // "YYYY-MM-DD"
  createdAt: string; // UTC ISO timestamp
  note?: string | null;
}

export interface Habit {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  localCreationDate: string; // "YYYY-MM-DD"
  updatedAt: string;
  currentStreak: number;
  longestStreak: number;
  isCompletedToday: boolean;
  totalCheckIns: number;
  recentCheckIns: CheckIn[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  error?: string;
  data: T;
}