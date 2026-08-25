import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { backfillCheckinSchema, checkinSchema } from '../validators/schemas';
import { calculateStreaks } from '../services/streakService';
import {
  getTodayLocalDate,
  getLocalDateString,
  isFutureLocalDate,
  isBeforeCreationDate,
} from '../services/timezoneService';

export async function checkInToday(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const habitId = req.params.id as string;

    const parseResult = checkinSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const habit = await prisma.habit.findUnique({
      where: { id: habitId },
      include: { checkIns: true },
    });

    if (!habit || habit.userId !== user.id) {
      res.status(404).json({
        success: false,
        error: 'Habit not found.',
      });
      return;
    }

    // Use the user's timezone to determine today's date
    const todayLocalDate = getTodayLocalDate(user.timezone);

    const existingCheckin = habit.checkIns.find((ci) => ci.localDate === todayLocalDate);
    if (existingCheckin) {
      res.status(409).json({
        success: false,
        error: `Habit is already checked in for today (${todayLocalDate}) in ${user.timezone}.`,
        localDate: todayLocalDate,
      });
      return;
    }

    const checkIn = await prisma.checkIn.create({
      data: {
        habitId,
        localDate: todayLocalDate,
        note: parseResult.data.note || null,
      },
    });

    const allDates = [...habit.checkIns.map((ci) => ci.localDate), todayLocalDate];
    const streakInfo = calculateStreaks(allDates, user.timezone);

    res.status(201).json({
      success: true,
      message: `Checked in for today (${todayLocalDate})!`,
      data: {
        checkIn,
        streaks: {
          currentStreak: streakInfo.currentStreak,
          longestStreak: streakInfo.longestStreak,
          isCompletedToday: streakInfo.isCompletedToday,
        },
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({
        success: false,
        error: 'A check-in already exists for this habit on this local day.',
      });
      return;
    }

    console.error('checkInToday error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record check-in.',
    });
  }
}

export async function backfillCheckIn(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const habitId = req.params.id as string;

    const parseResult = backfillCheckinSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const { date: targetLocalDate, note } = parseResult.data;

    const habit = await prisma.habit.findUnique({
      where: { id: habitId },
      include: { checkIns: true },
    });

    if (!habit || habit.userId !== user.id) {
      res.status(404).json({
        success: false,
        error: 'Habit not found.',
      });
      return;
    }

    const todayLocalDate = getTodayLocalDate(user.timezone);
    const habitCreationLocalDate = getLocalDateString(habit.createdAt, user.timezone);

    // A check-in cannot be added for a future date or before the habit was created

    if (isFutureLocalDate(targetLocalDate, user.timezone)) {
      res.status(400).json({
        success: false,
        error: `Cannot backfill a future date (${targetLocalDate}). Today in ${user.timezone} is ${todayLocalDate}.`,
      });
      return;
    }

    if (isBeforeCreationDate(targetLocalDate, habit.createdAt, user.timezone)) {
      res.status(400).json({
        success: false,
        error: `Cannot backfill date (${targetLocalDate}) before the habit was created (${habitCreationLocalDate}) in ${user.timezone}.`,
      });
      return;
    }

    const alreadyExists = habit.checkIns.some((ci) => ci.localDate === targetLocalDate);
    if (alreadyExists) {
      res.status(409).json({
        success: false,
        error: `Habit is already checked in for date ${targetLocalDate}.`,
      });
      return;
    }

    const checkIn = await prisma.checkIn.create({
      data: {
        habitId,
        localDate: targetLocalDate,
        note: note || null,
      },
    });

    const allDates = [...habit.checkIns.map((ci) => ci.localDate), targetLocalDate];
    const streakInfo = calculateStreaks(allDates, user.timezone);

    res.status(201).json({
      success: true,
      message: `Backfilled check-in for ${targetLocalDate} successfully!`,
      data: {
        checkIn,
        streaks: {
          currentStreak: streakInfo.currentStreak,
          longestStreak: streakInfo.longestStreak,
          isCompletedToday: streakInfo.isCompletedToday,
        },
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({
        success: false,
        error: 'A check-in already exists for this habit on this local day.',
      });
      return;
    }

    console.error('backfillCheckIn error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to backfill check-in.',
    });
  }
}

export async function deleteCheckIn(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const habitId = req.params.id as string;
    const localDate = req.params.localDate as string;

    const habit = await prisma.habit.findUnique({
      where: { id: habitId },
      include: { checkIns: true },
    });

    if (!habit || habit.userId !== user.id) {
      res.status(404).json({
        success: false,
        error: 'Habit not found.',
      });
      return;
    }

    const checkInToDelete = habit.checkIns.find((ci) => ci.localDate === localDate);
    if (!checkInToDelete) {
      res.status(404).json({
        success: false,
        error: `No check-in found for date ${localDate}.`,
      });
      return;
    }

    await prisma.checkIn.delete({
      where: { id: checkInToDelete.id },
    });

    const remainingDates = habit.checkIns
      .filter((ci) => ci.id !== checkInToDelete.id)
      .map((ci) => ci.localDate);

    const streakInfo = calculateStreaks(remainingDates, user.timezone);

    res.status(200).json({
      success: true,
      message: `Check-in for ${localDate} removed.`,
      data: {
        streaks: {
          currentStreak: streakInfo.currentStreak,
          longestStreak: streakInfo.longestStreak,
          isCompletedToday: streakInfo.isCompletedToday,
        },
      },
    });
  } catch (error: any) {
    console.error('deleteCheckIn error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete check-in.',
    });
  }
}

export async function getHabitHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const habitId = req.params.id as string;

    const habit = await prisma.habit.findUnique({
      where: { id: habitId },
      include: {
        checkIns: {
          orderBy: { localDate: 'desc' },
        },
      },
    });

    if (!habit || habit.userId !== user.id) {
      res.status(404).json({
        success: false,
        error: 'Habit not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        habitId: habit.id,
        habitName: habit.name,
        userTimezone: user.timezone,
        totalCheckIns: habit.checkIns.length,
        checkIns: habit.checkIns,
      },
    });
  } catch (error: any) {
    console.error('getHabitHistory error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch check-in history.',
    });
  }
}