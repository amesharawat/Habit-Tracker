import { DateTime } from 'luxon';

export function isValidTimezone(timezone: string): boolean {
  if (!timezone || typeof timezone !== 'string') return false;
  try {
    const dt = DateTime.now().setZone(timezone);
    return dt.isValid;
  } catch {
    return false;
  }
}

export function getLocalDateString(dateInput: Date | string = new Date(), timezone: string): string {
  const dt = typeof dateInput === 'string'
    ? DateTime.fromISO(dateInput, { zone: 'utc' }).setZone(timezone)
    : DateTime.fromJSDate(dateInput, { zone: 'utc' }).setZone(timezone);

  if (!dt.isValid) {
    throw new Error(`Invalid date or timezone provided: ${dateInput}, ${timezone}`);
  }

  return dt.toISODate()!; 
}


export function getTodayLocalDate(timezone: string, referenceTime?: DateTime | Date | string): string {
  if (referenceTime) {
    if (typeof referenceTime === 'string') {
      return DateTime.fromISO(referenceTime, { zone: 'utc' }).setZone(timezone).toISODate()!;
    }
    if (referenceTime instanceof Date) {
      return DateTime.fromJSDate(referenceTime, { zone: 'utc' }).setZone(timezone).toISODate()!;
    }
    return referenceTime.setZone(timezone).toISODate()!;
  }
  return DateTime.now().setZone(timezone).toISODate()!;
}


export function getYesterdayLocalDate(timezone: string, referenceTime?: DateTime | Date | string): string {
  let dt: DateTime;
  if (referenceTime) {
    if (typeof referenceTime === 'string') {
      dt = DateTime.fromISO(referenceTime, { zone: 'utc' }).setZone(timezone);
    } else if (referenceTime instanceof Date) {
      dt = DateTime.fromJSDate(referenceTime, { zone: 'utc' }).setZone(timezone);
    } else {
      dt = referenceTime.setZone(timezone);
    }
  } else {
    dt = DateTime.now().setZone(timezone);
  }

  return dt.minus({ days: 1 }).toISODate()!;
}


export function isFutureLocalDate(targetLocalDate: string, timezone: string, referenceTime?: DateTime | Date | string): boolean {
  const todayLocalDate = getTodayLocalDate(timezone, referenceTime);
  return targetLocalDate > todayLocalDate;
}


export function isBeforeCreationDate(targetLocalDate: string, habitCreatedAt: Date, timezone: string): boolean {
  const habitCreationLocalDate = getLocalDateString(habitCreatedAt, timezone);
  return targetLocalDate < habitCreationLocalDate;
}


export function shiftLocalDate(localDateStr: string, days: number): string {
  const dt = DateTime.fromISO(localDateStr, { zone: 'utc' }).plus({ days });
  return dt.toISODate()!;
}


export function diffInDays(date1Str: string, date2Str: string): number {
  const d1 = DateTime.fromISO(date1Str, { zone: 'utc' });
  const d2 = DateTime.fromISO(date2Str, { zone: 'utc' });
  return Math.round(d2.diff(d1, 'days').days);
}