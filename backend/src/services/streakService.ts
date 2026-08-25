import { DateTime } from 'luxon';
import { getTodayLocalDate, getYesterdayLocalDate, shiftLocalDate, diffInDays } from './timezoneService';

export interface StreakResult {
    currentStreak: number;
    longestStreak: number;
    isCompletedToday: boolean;
}

export function calculateStreaks(
    checkInDates: string[],
    userTimezone: string,
    referenceTime?: DateTime | Date | string
): StreakResult {
    if (!checkInDates || checkInDates.length === 0) {
        return {
            currentStreak: 0,
            longestStreak: 0,
            isCompletedToday: false,
        };
    }

    const uniqueDates = Array.from(new Set(checkInDates)).sort();
    const dateSet = new Set(uniqueDates); 

    const today = getTodayLocalDate(userTimezone, referenceTime);
    const yesterday = getYesterdayLocalDate(userTimezone, referenceTime);

    const isCompletedToday = dateSet.has(today);
    const isCompletedYesterday = dateSet.has(yesterday);

    // Calculate the current streak
    let currentStreak = 0;

    if (isCompletedToday) {
        let checkDate = today;
        while (dateSet.has(checkDate)) {
            currentStreak++;
            checkDate = shiftLocalDate(checkDate, -1); 
        }
    } else if (isCompletedYesterday) {
        // If today is not completed but yesterday is, the streak is still active
        let checkDate = yesterday;
        while (dateSet.has(checkDate)) {
            currentStreak++;
            checkDate = shiftLocalDate(checkDate, -1); // Step back 1 day
        }
    } else {
        currentStreak = 0;
    }

    // Calculate the longest streak
    let longestStreak = 0;
    let runningStreak = 0;

    for (let i = 0; i < uniqueDates.length; i++) {
        if (i === 0) {
            runningStreak = 1;
        } else {
            const prevDate = uniqueDates[i - 1];
            const currDate = uniqueDates[i];
            const gap = diffInDays(prevDate, currDate);

            if (gap === 1) {
                runningStreak++;
            } else {
                runningStreak = 1;
            }
        }

        // Update the longest streak
        if (runningStreak > longestStreak) {
            longestStreak = runningStreak;
        }
    }

    return {
        currentStreak,
        longestStreak,
        isCompletedToday,
    };
}