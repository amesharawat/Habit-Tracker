import { describe, it, expect } from 'vitest';
import { calculateStreaks } from '../services/streakService';
import { getLocalDateString } from '../services/timezoneService';

describe('Streak Calculation and Timezone Logic', () => {
  describe('Worked Example from Assignment', () => {
    const timezone = 'Asia/Kolkata';

    it('converts UTC timestamps to the correct local dates', () => {
      // Check-in A stays on March 10 in Asia/Kolkata
      const dateA = getLocalDateString('2026-03-10T14:30:00Z', timezone);
      expect(dateA).toBe('2026-03-10');

      // Check-in B is on March 11 in the user's timezone
      const dateB = getLocalDateString('2026-03-11T10:30:00Z', timezone);
      expect(dateB).toBe('2026-03-11');

      // Check-in C crosses midnight in the user's timezone
      const dateC = getLocalDateString('2026-03-11T21:30:00Z', timezone);
      expect(dateC).toBe('2026-03-12');

      // Check-in D still belongs to the same local day as C
      const dateD = getLocalDateString('2026-03-12T17:30:00Z', timezone);
      expect(dateD).toBe('2026-03-12');
    });

    it('calculates streaks correctly for the assignment example', () => {
      const step1 = calculateStreaks(['2026-03-10'], timezone, '2026-03-10T15:00:00Z');
      expect(step1.currentStreak).toBe(1);
      expect(step1.longestStreak).toBe(1);
      expect(step1.isCompletedToday).toBe(true);

      const step2 = calculateStreaks(['2026-03-10', '2026-03-11'], timezone, '2026-03-11T11:00:00Z');
      expect(step2.currentStreak).toBe(2);
      expect(step2.longestStreak).toBe(2);
      expect(step2.isCompletedToday).toBe(true);

      const step3 = calculateStreaks(
        ['2026-03-10', '2026-03-11', '2026-03-12'],
        timezone,
        '2026-03-12T04:00:00Z'
      );
      expect(step3.currentStreak).toBe(3);
      expect(step3.longestStreak).toBe(3);
      expect(step3.isCompletedToday).toBe(true);

      // Duplicate local dates should not increase the streak
      const step4 = calculateStreaks(
        ['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-12'],
        timezone,
        '2026-03-12T18:00:00Z'
      );
      expect(step4.currentStreak).toBe(3);
      expect(step4.longestStreak).toBe(3);
    });
  });

  describe('Current Streak', () => {
    const tz = 'UTC';
    const fakeNow = '2026-08-24T12:00:00Z';

    it('keeps the streak active when today is completed', () => {
      const dates = ['2026-08-22', '2026-08-23', '2026-08-24'];
      const result = calculateStreaks(dates, tz, fakeNow);
      expect(result.currentStreak).toBe(3);
      expect(result.longestStreak).toBe(3);
      expect(result.isCompletedToday).toBe(true);
    });

    it('keeps the streak active when yesterday is completed', () => {
      const dates = ['2026-08-22', '2026-08-23'];
      const result = calculateStreaks(dates, tz, fakeNow);
      expect(result.currentStreak).toBe(2);
      expect(result.longestStreak).toBe(2);
      expect(result.isCompletedToday).toBe(false);
    });

    it('resets the current streak when today and yesterday are missed', () => {
      const dates = ['2026-08-20', '2026-08-21', '2026-08-22'];

      const result = calculateStreaks(dates, tz, fakeNow);
      expect(result.currentStreak).toBe(0);

      // The previous longest streak should still be preserved
      expect(result.longestStreak).toBe(3);

      expect(result.isCompletedToday).toBe(false);
    });
  });

  describe('Backfilling', () => {
    const tz = 'America/New_York';
    const fakeNow = '2026-08-24T15:00:00Z';

    it('joins two streaks when the missing date is backfilled', () => {
      // Aug 21 is missing, so the streak is broken
      const beforeBackfill = calculateStreaks(
        ['2026-08-18', '2026-08-19', '2026-08-20', '2026-08-22', '2026-08-23', '2026-08-24'],
        tz,
        fakeNow
      );
      expect(beforeBackfill.currentStreak).toBe(3);

      const afterBackfill = calculateStreaks(
        ['2026-08-18', '2026-08-19', '2026-08-20', '2026-08-21', '2026-08-22', '2026-08-23', '2026-08-24'],
        tz,
        fakeNow
      );

      expect(afterBackfill.currentStreak).toBe(7);
      expect(afterBackfill.longestStreak).toBe(7);
    });
  });
});