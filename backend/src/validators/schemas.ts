import { z } from 'zod';
import { isValidTimezone } from '../services/timezoneService';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  timezone: z
    .string()
    .refine((tz) => isValidTimezone(tz), {
      message: 'Invalid IANA timezone identifier (e.g., Asia/Kolkata, America/New_York)',
    })
    .default('Asia/Kolkata'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateTimezoneSchema = z.object({
  timezone: z.string().refine((tz) => isValidTimezone(tz), {
    message: 'Invalid IANA timezone identifier (e.g., Asia/Kolkata, America/New_York)',
  }),
});

export const createHabitSchema = z.object({
  name: z.string().min(1, 'Habit name is required').max(100, 'Habit name too long').trim(),
  description: z.string().max(500, 'Description too long').trim().optional().nullable(),
});

export const updateHabitSchema = z.object({
  name: z.string().min(1, 'Habit name cannot be empty').max(100, 'Habit name too long').trim().optional(),
  description: z.string().max(500, 'Description too long').trim().optional().nullable(),
});

// Matches dates in YYYY-MM-DD format
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const backfillCheckinSchema = z.object({
  date: z
    .string()
    .regex(ISO_DATE_REGEX, 'Date must be formatted as YYYY-MM-DD')
    .refine((d) => !isNaN(Date.parse(d)), {
      message: 'Invalid calendar date',
    }),
  note: z.string().max(200, 'Note too long').trim().optional().nullable(),
});

export const checkinSchema = z.object({
  note: z.string().max(200, 'Note too long').trim().optional().nullable(),
});