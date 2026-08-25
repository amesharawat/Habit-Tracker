import axios from 'axios';
import type { User, Habit, CheckIn, ApiResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to authenticated requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function fetchHabits(): Promise<ApiResponse<{ habits: Habit[]; userTimezone: string }>> {
  const res = await apiClient.get('/habits');
  return res.data;
}

export async function createHabit(data: { name: string; description?: string }): Promise<ApiResponse<{ habit: Habit }>> {
  const res = await apiClient.post('/habits', data);
  return res.data;
}

export async function updateHabit(id: string, data: { name?: string; description?: string }): Promise<ApiResponse<{ habit: Habit }>> {
  const res = await apiClient.patch(`/habits/${id}`, data);
  return res.data;
}

export async function deleteHabit(id: string): Promise<ApiResponse<null>> {
  const res = await apiClient.delete(`/habits/${id}`);
  return res.data;
}

export async function checkInToday(habitId: string, note?: string): Promise<ApiResponse<{ checkIn: CheckIn; streaks: Record<string, unknown> }>> {
  const res = await apiClient.post(`/habits/${habitId}/checkin`, { note });
  return res.data;
}

export async function backfillCheckIn(habitId: string, date: string, note?: string): Promise<ApiResponse<{ checkIn: CheckIn; streaks: Record<string, unknown> }>> {
  const res = await apiClient.post(`/habits/${habitId}/backfill`, { date, note });
  return res.data;
}

export async function deleteCheckIn(habitId: string, localDate: string): Promise<ApiResponse<{ streaks: Record<string, unknown> }>> {
  const res = await apiClient.delete(`/habits/${habitId}/checkin/${localDate}`);
  return res.data;
}

export async function fetchHabitHistory(habitId: string): Promise<ApiResponse<{ habitId: string; habitName: string; userTimezone: string; totalCheckIns: number; checkIns: CheckIn[] }>> {
  const res = await apiClient.get(`/habits/${habitId}/history`);
  return res.data;
}

export async function updateUserTimezone(timezone: string): Promise<ApiResponse<{ user: User }>> {
  const res = await apiClient.patch('/auth/timezone', { timezone });
  return res.data;
}