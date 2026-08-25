import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { createHabitSchema, updateHabitSchema } from '../validators/schemas';
import { calculateStreaks } from '../services/streakService';
import { getLocalDateString } from '../services/timezoneService';

export async function createHabit(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const parseResult = createHabitSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const { name, description } = parseResult.data;

    const habit = await prisma.habit.create({
      data: {
        name,
        description: description || null,
        userId: user.id,
      },
      include: {
        checkIns: true,
      },
    });

    // Convert the creation time to the user's local date
    const localCreationDate = getLocalDateString(habit.createdAt, user.timezone);

    res.status(201).json({
      success: true,
      message: 'Habit created successfully.',
      data: {
        habit: {
          ...habit,
          localCreationDate,
          currentStreak: 0,
          longestStreak: 0,
          isCompletedToday: false,
        },
      },
    });
  } catch (error: any) {
    console.error('createHabit error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create habit.',
    });
  }
}

export async function getHabits(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;

    const habits = await prisma.habit.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        checkIns: {
          orderBy: { localDate: 'desc' },
        },
      },
    });

    const habitsWithStreaks = habits.map((habit) => {
      const checkInDates = habit.checkIns.map((ci) => ci.localDate);
      const streakInfo = calculateStreaks(checkInDates, user.timezone);
      const localCreationDate = getLocalDateString(habit.createdAt, user.timezone);

      return {
        id: habit.id,
        name: habit.name,
        description: habit.description,
        createdAt: habit.createdAt,
        localCreationDate,
        updatedAt: habit.updatedAt,
        currentStreak: streakInfo.currentStreak,
        longestStreak: streakInfo.longestStreak,
        isCompletedToday: streakInfo.isCompletedToday,
        totalCheckIns: habit.checkIns.length,
        recentCheckIns: habit.checkIns.slice(0, 14),  // Only return the last 14 check-ins for the habit list
      };
    });

    res.status(200).json({
      success: true,
      data: {
        habits: habitsWithStreaks,
        userTimezone: user.timezone,
      },
    });
  } catch (error: any) {
    console.error('getHabits error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch habits.',
    });
  }
}

export async function getHabitById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const id = req.params.id as string;

    const habit = await prisma.habit.findUnique({
      where: { id },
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

    const checkInDates = habit.checkIns.map((ci) => ci.localDate);
    const streakInfo = calculateStreaks(checkInDates, user.timezone);
    const localCreationDate = getLocalDateString(habit.createdAt, user.timezone);

    res.status(200).json({
      success: true,
      data: {
        habit: {
          id: habit.id,
          name: habit.name,
          description: habit.description,
          createdAt: habit.createdAt,
          localCreationDate,
          updatedAt: habit.updatedAt,
          currentStreak: streakInfo.currentStreak,
          longestStreak: streakInfo.longestStreak,
          isCompletedToday: streakInfo.isCompletedToday,
          checkIns: habit.checkIns,
        },
      },
    });
  } catch (error: any) {
    console.error('getHabitById error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch habit details.',
    });
  }
}

export async function updateHabit(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const id = req.params.id as string;

    const parseResult = updateHabitSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const habit = await prisma.habit.findUnique({ where: { id } });

    if (!habit || habit.userId !== user.id) {
      res.status(404).json({
        success: false,
        error: 'Habit not found.',
      });
      return;
    }

    const updatedHabit = await prisma.habit.update({
      where: { id },
      data: {
        name: parseResult.data.name ?? habit.name,
        description: parseResult.data.description !== undefined ? parseResult.data.description : habit.description,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Habit updated successfully.',
      data: { habit: updatedHabit },
    });
  } catch (error: any) {
    console.error('updateHabit error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update habit.',
    });
  }
}

export async function deleteHabit(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const id = req.params.id as string;

    const habit = await prisma.habit.findUnique({ where: { id } });

    if (!habit || habit.userId !== user.id) {
      res.status(404).json({
        success: false,
        error: 'Habit not found.',
      });
      return;
    }

    await prisma.habit.delete({ where: { id } });

    res.status(200).json({
      success: true,
      message: 'Habit deleted successfully.',
    });
  } catch (error: any) {
    console.error('deleteHabit error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete habit.',
    });
  }
}