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

export function formatShortDateLabel(dateStr: string, now = new Date()): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  const sameYear = parsed.getFullYear() === now.getFullYear();
  return parsed.toLocaleDateString(
    undefined,
    sameYear
      ? { month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" },
  );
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

export function getMonthlyPatternOptions(dateStr: string): MonthlyPatternOption[] {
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

  const options: MonthlyPatternOption[] = [
    {
      key: `day:${day}`,
      label: `Monthly on day ${day}`,
      pattern: { kind: "dayOfMonth", day },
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

function computeNthWeekdayInMonth(
  year: number,
  month: number,
  ordinal: 1 | 2 | 3 | 4 | -1,
  weekday: Weekday,
): Date {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const matchingDays: number[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    if (new Date(year, month, d).getDay() === weekday) {
      matchingDays.push(d);
    }
  }
  const chosenDay =
    ordinal === -1
      ? matchingDays[matchingDays.length - 1]
      : matchingDays[Math.min(ordinal - 1, matchingDays.length - 1)];
  return new Date(year, month, chosenDay);
}

/**
 * Computes the next scheduled due date ("YYYY-MM-DD") after completing an occurrence
 * with `currentDueDate`, advancing from the scheduled due date (Google Tasks style).
 * Returns null if the recurrence series has reached its end condition.
 */
export function computeNextOccurrenceDate(
  currentDueDate: string,
  recurrence: TaskRecurrence,
): string | null {
  const current = parseLocalDate(currentDueDate);
  if (!current) return null;

  const rule = sanitizeRecurrence(recurrence, currentDueDate);
  const nextCompletedCount = rule.completedCount + 1;

  if (rule.end.kind === "afterCount" && nextCompletedCount >= rule.end.count) {
    return null;
  }

  let candidate: Date;

  if (rule.frequency === "day") {
    candidate = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + rule.interval,
    );
  } else if (rule.frequency === "week") {
    const currentWeekday = current.getDay() as Weekday;
    const days = normalizeWeekdays(rule.weekdays, currentWeekday);
    const nextInSameWeek = days.find((d) => d > currentWeekday);
    const daysToAdd =
      nextInSameWeek !== undefined
        ? nextInSameWeek - currentWeekday
        : rule.interval * 7 - currentWeekday + days[0];
    candidate = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + daysToAdd,
    );
  } else {
    const totalMonths = current.getFullYear() * 12 + current.getMonth() + rule.interval;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = totalMonths % 12;
    const pattern = rule.monthly ?? { kind: "dayOfMonth", day: current.getDate() };

    if (pattern.kind === "dayOfMonth") {
      const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
      const targetDay = Math.min(pattern.day, daysInTargetMonth);
      candidate = new Date(targetYear, targetMonth, targetDay);
    } else {
      candidate = computeNthWeekdayInMonth(
        targetYear,
        targetMonth,
        pattern.ordinal,
        pattern.weekday,
      );
    }
  }

  const candidateStr = formatLocalDate(candidate);

  if (rule.end.kind === "onDate" && candidateStr > rule.end.date) {
    return null;
  }

  return candidateStr;
}

export function getDefaultEndDate(startDateStr: string): string {
  const parsed = parseLocalDate(startDateStr) ?? new Date();
  const totalMonths = parsed.getFullYear() * 12 + parsed.getMonth() + 1;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const targetDay = Math.min(parsed.getDate(), daysInTargetMonth);
  return formatLocalDate(new Date(targetYear, targetMonth, targetDay));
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

export function areRecurrencesEqual(
  a: TaskRecurrence | undefined,
  b: TaskRecurrence | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}
