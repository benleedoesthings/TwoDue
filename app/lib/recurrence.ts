import type {
  MonthlyPattern,
  RecurrenceEnd,
  RecurrenceFrequency,
  TaskRecurrence,
  Weekday,
} from "~/types/todo";

export const WEEKDAY_SHORT: readonly string[] = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

export const WEEKDAY_FULL: readonly string[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const WEEKDAY_INITIAL: readonly string[] = ["S", "M", "T", "W", "T", "F", "S"];

const ORDINAL_WORDS: Record<1 | 2 | 3 | 4 | -1, string> = {
  1: "first",
  2: "second",
  3: "third",
  4: "fourth",
  [-1]: "last",
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_24_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseLocalDate(dateStr: string): Date | null {
  const match = DATE_RE.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getOffsetLocalDate(offsetDays = 0, now = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return formatLocalDate(date);
}

export function isValidDueTime(value: string): boolean {
  return TIME_24_RE.test(value);
}

export function formatTimeLabel(dueTime: string): string {
  const match = TIME_24_RE.exec(dueTime);
  if (!match) return dueTime;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${String(minutes).padStart(2, "0")} ${period}`;
}

/**
 * Parses flexible user-typed times ("9:00 AM", "2:30pm", "9am", "14:30", "9:05")
 * into normalized 24-hour "HH:mm" format. Returns null if invalid.
 */
export function parseTimeInput(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase().replace(/\./g, "");
  if (!trimmed) return null;

  const match = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/.exec(trimmed);
  if (!match) return null;

  const rawHour = Number(match[1]);
  const minutes = match[2] !== undefined ? Number(match[2]) : 0;
  const meridiem = match[3];

  if (minutes < 0 || minutes > 59) return null;

  let hour24: number;
  if (meridiem) {
    if (rawHour < 1 || rawHour > 12) return null;
    if (meridiem === "am") {
      hour24 = rawHour === 12 ? 0 : rawHour;
    } else {
      hour24 = rawHour === 12 ? 12 : rawHour + 12;
    }
  } else {
    if (rawHour < 0 || rawHour > 23) return null;
    hour24 = rawHour;
  }

  return `${String(hour24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export interface TimePreset {
  value: string;
  label: string;
}

export const TIME_PRESETS: readonly TimePreset[] = Array.from({ length: 48 }, (_, index) => {
  const hours = Math.floor(index / 2);
  const minutes = (index % 2) * 30;
  const value = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  return { value, label: formatTimeLabel(value) };
});

const SHORT_DATE_FMT = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

const SHORT_DATE_YEAR_FMT = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatShortDateLabel(dateStr: string, now = new Date()): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.getFullYear() === now.getFullYear()
    ? SHORT_DATE_FMT.format(parsed)
    : SHORT_DATE_YEAR_FMT.format(parsed);
}

export function formatDueLabel(
  dueDate: string,
  dueTime?: string,
  now = new Date(),
): { label: string; overdue: boolean } {
  const today = getOffsetLocalDate(0, now);
  const tomorrow = getOffsetLocalDate(1, now);
  const yesterday = getOffsetLocalDate(-1, now);

  let dateLabel: string;
  if (dueDate === today) {
    dateLabel = "Today";
  } else if (dueDate === tomorrow) {
    dateLabel = "Tomorrow";
  } else if (dueDate === yesterday) {
    dateLabel = "Yesterday";
  } else {
    dateLabel = formatShortDateLabel(dueDate, now);
  }

  const validTime = dueTime && isValidDueTime(dueTime) ? dueTime : undefined;
  const label = validTime ? `${dateLabel}, ${formatTimeLabel(validTime)}` : dateLabel;

  let overdue = false;
  if (dueDate < today) {
    overdue = true;
  } else if (dueDate === today && validTime) {
    const currentHHmm = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes(),
    ).padStart(2, "0")}`;
    overdue = validTime < currentHHmm;
  }

  return { label, overdue };
}

export interface MonthlyPatternOption {
  key: string;
  label: string;
  pattern: MonthlyPattern;
}

export function serializeMonthlyPattern(pattern: MonthlyPattern): string {
  if (pattern.kind === "dayOfMonth") {
    return `day:${pattern.day}`;
  }
  return `nth:${pattern.ordinal}:${pattern.weekday}`;
}

export function getMonthlyPatternOptions(
  dateStr: string,
  existingPattern?: MonthlyPattern,
): MonthlyPatternOption[] {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    return [
      {
        key: "day:1",
        label: "Monthly on day 1",
        pattern: { kind: "dayOfMonth", day: 1 },
      },
    ];
  }

  const year = parsed.getFullYear();
  const month = parsed.getMonth();
  const day = parsed.getDate();
  const weekday = parsed.getDay() as Weekday;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekOfMonth = Math.ceil(day / 7);
  const isLastOfWeekday = day + 7 > daysInMonth;

  // Preserve an existing month-end anchor (e.g. day 31 when viewing Feb 28)
  const effectiveDay =
    existingPattern?.kind === "dayOfMonth" &&
    existingPattern.day > day &&
    Math.min(existingPattern.day, daysInMonth) === day
      ? existingPattern.day
      : day;

  const options: MonthlyPatternOption[] = [
    {
      key: `day:${effectiveDay}`,
      label: `Monthly on day ${effectiveDay}`,
      pattern: { kind: "dayOfMonth", day: effectiveDay },
    },
  ];

  if (weekOfMonth >= 1 && weekOfMonth <= 4) {
    const ordinal = weekOfMonth as 1 | 2 | 3 | 4;
    options.push({
      key: `nth:${ordinal}:${weekday}`,
      label: `Monthly on the ${ORDINAL_WORDS[ordinal]} ${WEEKDAY_FULL[weekday]}`,
      pattern: { kind: "nthWeekday", ordinal, weekday },
    });
  }

  if (isLastOfWeekday) {
    options.push({
      key: `nth:-1:${weekday}`,
      label: `Monthly on the last ${WEEKDAY_FULL[weekday]}`,
      pattern: { kind: "nthWeekday", ordinal: -1, weekday },
    });
  }

  return options;
}

function normalizeWeekdays(weekdays: Weekday[] | undefined, fallbackWeekday: Weekday): Weekday[] {
  if (!Array.isArray(weekdays) || weekdays.length === 0) {
    return [fallbackWeekday];
  }
  const unique = Array.from(
    new Set(
      weekdays.filter(
        (d): d is Weekday => Number.isInteger(d) && d >= 0 && d <= 6,
      ),
    ),
  ).sort((a, b) => a - b);

  return unique.length > 0 ? unique : [fallbackWeekday];
}

function normalizeMonthlyPattern(
  monthly: MonthlyPattern | undefined,
  anchorDate: Date,
): MonthlyPattern {
  if (!monthly) {
    return { kind: "dayOfMonth", day: anchorDate.getDate() };
  }
  if (monthly.kind === "dayOfMonth") {
    const day = Math.max(1, Math.min(31, Math.floor(monthly.day) || anchorDate.getDate()));
    return { kind: "dayOfMonth", day };
  }
  const validOrdinal =
    monthly.ordinal === 1 ||
    monthly.ordinal === 2 ||
    monthly.ordinal === 3 ||
    monthly.ordinal === 4 ||
    monthly.ordinal === -1
      ? monthly.ordinal
      : -1;
  const validWeekday =
    Number.isInteger(monthly.weekday) && monthly.weekday >= 0 && monthly.weekday <= 6
      ? (monthly.weekday as Weekday)
      : (anchorDate.getDay() as Weekday);
  return { kind: "nthWeekday", ordinal: validOrdinal, weekday: validWeekday };
}

function normalizeEnd(end: RecurrenceEnd | undefined): RecurrenceEnd {
  if (!end) return { kind: "never" };
  if (end.kind === "onDate") {
    return parseLocalDate(end.date) ? { kind: "onDate", date: end.date } : { kind: "never" };
  }
  if (end.kind === "afterCount") {
    const count = Math.max(1, Math.min(999, Math.floor(end.count) || 1));
    return { kind: "afterCount", count };
  }
  return { kind: "never" };
}

export function sanitizeRecurrence(
  recurrence: TaskRecurrence,
  anchorDateStr?: string,
): TaskRecurrence {
  const anchor = (anchorDateStr && parseLocalDate(anchorDateStr)) || new Date();
  const frequency: RecurrenceFrequency =
    recurrence.frequency === "day" ||
    recurrence.frequency === "week" ||
    recurrence.frequency === "month"
      ? recurrence.frequency
      : "day";
  const interval = Math.max(1, Math.min(999, Math.floor(recurrence.interval) || 1));
  const completedCount = Math.max(0, Math.floor(recurrence.completedCount) || 0);
  const end = normalizeEnd(recurrence.end);

  if (frequency === "week") {
    return {
      interval,
      frequency,
      weekdays: normalizeWeekdays(recurrence.weekdays, anchor.getDay() as Weekday),
      end,
      completedCount,
    };
  }

  if (frequency === "month") {
    return {
      interval,
      frequency,
      monthly: normalizeMonthlyPattern(recurrence.monthly, anchor),
      end,
      completedCount,
    };
  }

  return {
    interval,
    frequency,
    end,
    completedCount,
  };
}

function addMonthsClamped(date: Date, months: number, anchorDay = date.getDate()): Date {
  const totalMonths = date.getFullYear() * 12 + date.getMonth() + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  return new Date(targetYear, targetMonth, Math.min(anchorDay, daysInTargetMonth));
}

function computeNthWeekdayInMonth(
  year: number,
  month: number,
  ordinal: 1 | 2 | 3 | 4 | -1,
  weekday: Weekday,
): Date {
  const firstDow = new Date(year, month, 1).getDay();
  const firstOccurrence = 1 + ((weekday - firstDow + 7) % 7);
  if (ordinal === -1) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const lastOccurrence =
      firstOccurrence + 7 * Math.floor((daysInMonth - firstOccurrence) / 7);
    return new Date(year, month, lastOccurrence);
  }
  return new Date(year, month, firstOccurrence + 7 * (ordinal - 1));
}

/**
 * Snaps a start date forward to the nearest matching weekday in `weekdays`
 * if the date's weekday is not included (matching Google Calendar behavior).
 */
export function snapStartDateToWeekdays(
  dateStr: string,
  weekdays: readonly Weekday[],
): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed || weekdays.length === 0) return dateStr;
  const currentDow = parsed.getDay() as Weekday;
  if (weekdays.includes(currentDow)) return dateStr;
  const sorted = [...weekdays].sort((a, b) => a - b);
  const nextInWeek = sorted.find((d) => d > currentDow);
  const delta = nextInWeek !== undefined ? nextInWeek - currentDow : 7 - currentDow + sorted[0];
  return formatLocalDate(
    new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + delta),
  );
}

/**
 * Computes the next scheduled due date ("YYYY-MM-DD") from a sanitized recurrence rule,
 * advancing from `currentDueDate` (Google Tasks style).
 * Returns null if the recurrence series has reached its end condition.
 */
export function computeNextOccurrenceDate(
  currentDueDate: string,
  recurrence: TaskRecurrence,
): string | null {
  const current = parseLocalDate(currentDueDate);
  if (!current) return null;

  const nextCompletedCount = recurrence.completedCount + 1;
  if (recurrence.end.kind === "afterCount" && nextCompletedCount >= recurrence.end.count) {
    return null;
  }

  let candidate: Date;

  if (recurrence.frequency === "day") {
    candidate = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + recurrence.interval,
    );
  } else if (recurrence.frequency === "week") {
    const currentWeekday = current.getDay() as Weekday;
    const days =
      recurrence.weekdays && recurrence.weekdays.length > 0
        ? recurrence.weekdays
        : [currentWeekday];
    const nextInSameWeek = days.find((d) => d > currentWeekday);
    const daysToAdd =
      nextInSameWeek !== undefined
        ? nextInSameWeek - currentWeekday
        : recurrence.interval * 7 - currentWeekday + days[0];
    candidate = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + daysToAdd,
    );
  } else {
    const pattern = recurrence.monthly ?? { kind: "dayOfMonth", day: current.getDate() };
    if (pattern.kind === "dayOfMonth") {
      candidate = addMonthsClamped(current, recurrence.interval, pattern.day);
    } else {
      const totalMonths = current.getFullYear() * 12 + current.getMonth() + recurrence.interval;
      candidate = computeNthWeekdayInMonth(
        Math.floor(totalMonths / 12),
        totalMonths % 12,
        pattern.ordinal,
        pattern.weekday,
      );
    }
  }

  const candidateStr = formatLocalDate(candidate);

  if (recurrence.end.kind === "onDate" && candidateStr > recurrence.end.date) {
    return null;
  }

  return candidateStr;
}

/** Sanitizes untrusted input before computing the next occurrence date. */
export function computeNextOccurrenceDateSafe(
  currentDueDate: string,
  recurrence: TaskRecurrence,
): string | null {
  return computeNextOccurrenceDate(
    currentDueDate,
    sanitizeRecurrence(recurrence, currentDueDate),
  );
}

export function getDefaultEndDate(startDateStr: string): string {
  const parsed = parseLocalDate(startDateStr) ?? new Date();
  return formatLocalDate(addMonthsClamped(parsed, 1));
}

export function formatRecurrenceSummary(
  recurrence: TaskRecurrence,
  dueDate?: string,
  now = new Date(),
): string {
  const rule = sanitizeRecurrence(recurrence, dueDate);
  let base: string;

  if (rule.frequency === "day") {
    base = rule.interval === 1 ? "Daily" : `Every ${rule.interval} days`;
  } else if (rule.frequency === "week") {
    const days = rule.weekdays ?? [];
    const dayText = days.map((d) => WEEKDAY_SHORT[d]).join(", ");
    const prefix = rule.interval === 1 ? "Weekly" : `Every ${rule.interval} weeks`;
    base = dayText ? `${prefix} on ${dayText}` : prefix;
  } else {
    const prefix = rule.interval === 1 ? "Monthly" : `Every ${rule.interval} months`;
    if (rule.monthly?.kind === "nthWeekday") {
      base = `${prefix} on the ${ORDINAL_WORDS[rule.monthly.ordinal]} ${WEEKDAY_FULL[rule.monthly.weekday]}`;
    } else if (rule.monthly?.kind === "dayOfMonth") {
      base = `${prefix} on day ${rule.monthly.day}`;
    } else {
      base = prefix;
    }
  }

  if (rule.end.kind === "onDate") {
    return `${base}, until ${formatShortDateLabel(rule.end.date, now)}`;
  }
  if (rule.end.kind === "afterCount") {
    const remaining = Math.max(1, rule.end.count - rule.completedCount);
    if (rule.completedCount > 0) {
      return `${base}, ${remaining} ${remaining === 1 ? "time" : "times"} left`;
    }
    return `${base}, ${rule.end.count} ${rule.end.count === 1 ? "time" : "times"}`;
  }
  return base;
}

function areEndsEqual(a: RecurrenceEnd, b: RecurrenceEnd): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "onDate" && b.kind === "onDate") return a.date === b.date;
  if (a.kind === "afterCount" && b.kind === "afterCount") return a.count === b.count;
  return true;
}

function areMonthlyEqual(
  a: MonthlyPattern | undefined,
  b: MonthlyPattern | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "dayOfMonth" && b.kind === "dayOfMonth") return a.day === b.day;
  if (a.kind === "nthWeekday" && b.kind === "nthWeekday") {
    return a.ordinal === b.ordinal && a.weekday === b.weekday;
  }
  return false;
}

function areWeekdaysEqual(
  a: Weekday[] | undefined,
  b: Weekday[] | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function areRecurrencesEqual(
  a: TaskRecurrence | undefined,
  b: TaskRecurrence | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.interval === b.interval &&
    a.frequency === b.frequency &&
    a.completedCount === b.completedCount &&
    areEndsEqual(a.end, b.end) &&
    areWeekdaysEqual(a.weekdays, b.weekdays) &&
    areMonthlyEqual(a.monthly, b.monthly)
  );
}
