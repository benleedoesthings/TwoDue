import { describe, expect, it } from "vitest";
import {
  areRecurrencesEqual,
  computeNextOccurrenceDate,
  formatDueLabel,
  formatRecurrenceSummary,
  formatTimeLabel,
  getMonthlyPatternOptions,
  parseTimeInput,
  snapStartDateToWeekdays,
} from "~/lib/recurrence";
import type { TaskRecurrence } from "~/types/todo";

describe("recurrence engine", () => {
  describe("time parsing & formatting", () => {
    it("parses 12h and 24h time inputs into normalized HH:mm", () => {
      expect(parseTimeInput("9:00 AM")).toBe("09:00");
      expect(parseTimeInput("9:15am")).toBe("09:15");
      expect(parseTimeInput("9am")).toBe("09:00");
      expect(parseTimeInput("12:00 AM")).toBe("00:00");
      expect(parseTimeInput("12:30 PM")).toBe("12:30");
      expect(parseTimeInput("2:45 p.m.")).toBe("14:45");
      expect(parseTimeInput("14:30")).toBe("14:30");
      expect(parseTimeInput("0:05")).toBe("00:05");
      expect(parseTimeInput("23:59")).toBe("23:59");
    });

    it("rejects invalid time strings", () => {
      expect(parseTimeInput("")).toBeNull();
      expect(parseTimeInput("25:00")).toBeNull();
      expect(parseTimeInput("13:00 PM")).toBeNull();
      expect(parseTimeInput("0:30 AM")).toBeNull();
      expect(parseTimeInput("9:60 AM")).toBeNull();
      expect(parseTimeInput("nope")).toBeNull();
    });

    it("formats HH:mm cleanly into 12-hour labels", () => {
      expect(formatTimeLabel("00:00")).toBe("12:00 AM");
      expect(formatTimeLabel("09:05")).toBe("9:05 AM");
      expect(formatTimeLabel("12:00")).toBe("12:00 PM");
      expect(formatTimeLabel("14:30")).toBe("2:30 PM");
    });
  });

  describe("formatDueLabel", () => {
    const fixedNow = new Date(2026, 11, 25, 14, 0, 0); // Dec 25, 2026 2:00 PM

    it("formats relative dates with and without times", () => {
      expect(formatDueLabel("2026-12-25", undefined, fixedNow)).toEqual({
        label: "Today",
        overdue: false,
      });
      expect(formatDueLabel("2026-12-26", "09:30", fixedNow)).toEqual({
        label: "Tomorrow, 9:30 AM",
        overdue: false,
      });
      expect(formatDueLabel("2026-12-24", undefined, fixedNow)).toEqual({
        label: "Yesterday",
        overdue: true,
      });
    });

    it("evaluates overdue status using dueTime on today", () => {
      expect(formatDueLabel("2026-12-25", "13:59", fixedNow)).toEqual({
        label: "Today, 1:59 PM",
        overdue: true,
      });
      expect(formatDueLabel("2026-12-25", "14:00", fixedNow)).toEqual({
        label: "Today, 2:00 PM",
        overdue: false,
      });
      expect(formatDueLabel("2026-12-25", "16:30", fixedNow)).toEqual({
        label: "Today, 4:30 PM",
        overdue: false,
      });
    });
  });

  describe("computeNextOccurrenceDate", () => {
    it("advances daily tasks by interval days", () => {
      const daily: TaskRecurrence = {
        interval: 1,
        frequency: "day",
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-31", daily)).toBe("2027-01-01");

      const every3Days: TaskRecurrence = {
        interval: 3,
        frequency: "day",
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-02-27", every3Days)).toBe("2026-03-02");
    });

    it("advances weekly tasks across multi-weekday schedules and multi-week intervals", () => {
      // 2026-12-21 is Monday (1)
      const mwf: TaskRecurrence = {
        interval: 1,
        frequency: "week",
        weekdays: [1, 3, 5],
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-21", mwf)).toBe("2026-12-23"); // Wed
      expect(computeNextOccurrenceDate("2026-12-23", mwf)).toBe("2026-12-25"); // Fri
      expect(computeNextOccurrenceDate("2026-12-25", mwf)).toBe("2026-12-28"); // Next Mon

      // Every 2 weeks on Mon & Fri: from Fri Dec 25 -> skips week of Dec 28, lands on Mon Jan 4
      const biweekly: TaskRecurrence = {
        interval: 2,
        frequency: "week",
        weekdays: [1, 5],
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-25", biweekly)).toBe("2027-01-04");
    });

    it("preserves anchor day-of-month across short months and leap years", () => {
      const monthly31: TaskRecurrence = {
        interval: 1,
        frequency: "month",
        monthly: { kind: "dayOfMonth", day: 31 },
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-01-31", monthly31)).toBe("2026-02-28");
      expect(computeNextOccurrenceDate("2026-02-28", monthly31)).toBe("2026-03-31");
      expect(computeNextOccurrenceDate("2026-03-31", monthly31)).toBe("2026-04-30");
      // Leap year 2028
      expect(computeNextOccurrenceDate("2028-01-31", monthly31)).toBe("2028-02-29");
      expect(computeNextOccurrenceDate("2028-02-29", monthly31)).toBe("2028-03-31");
    });

    it("computes monthly nth weekday and last weekday accurately", () => {
      // Dec 25, 2026 is the 4th (and last) Friday
      const fourthFriday: TaskRecurrence = {
        interval: 1,
        frequency: "month",
        monthly: { kind: "nthWeekday", ordinal: 4, weekday: 5 },
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-25", fourthFriday)).toBe("2027-01-22");

      const lastFriday: TaskRecurrence = {
        interval: 1,
        frequency: "month",
        monthly: { kind: "nthWeekday", ordinal: -1, weekday: 5 },
        end: { kind: "never" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-25", lastFriday)).toBe("2027-01-29");
    });

    it("respects onDate (inclusive) and afterCount end conditions", () => {
      const untilDec27: TaskRecurrence = {
        interval: 1,
        frequency: "day",
        end: { kind: "onDate", date: "2026-12-27" },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-26", untilDec27)).toBe("2026-12-27");
      expect(computeNextOccurrenceDate("2026-12-27", untilDec27)).toBeNull();

      const after3: TaskRecurrence = {
        interval: 1,
        frequency: "day",
        end: { kind: "afterCount", count: 3 },
        completedCount: 0,
      };
      expect(computeNextOccurrenceDate("2026-12-25", after3)).toBe("2026-12-26");
      expect(
        computeNextOccurrenceDate("2026-12-26", { ...after3, completedCount: 1 }),
      ).toBe("2026-12-27");
      expect(
        computeNextOccurrenceDate("2026-12-27", { ...after3, completedCount: 2 }),
      ).toBeNull();
    });
  });

  describe("monthly options & summaries", () => {
    it("offers fourth and last weekday options when a 4th weekday is also the last in the month", () => {
      const options = getMonthlyPatternOptions("2026-12-25"); // 4th & last Friday
      expect(options.map((o) => o.label)).toEqual([
        "Monthly on day 25",
        "Monthly on the fourth Friday",
        "Monthly on the last Friday",
      ]);
    });

    it("formats readable recurrence summaries", () => {
      expect(
        formatRecurrenceSummary({
          interval: 2,
          frequency: "week",
          weekdays: [1, 3, 5],
          end: { kind: "afterCount", count: 5 },
          completedCount: 2,
        }),
      ).toBe("Every 2 weeks on Mon, Wed, Fri, 3 times left");
    });

    it("preserves a clamped month-end anchor option (e.g. day 31 on Feb 28)", () => {
      const options = getMonthlyPatternOptions("2026-02-28", {
        kind: "dayOfMonth",
        day: 31,
      });
      expect(options[0]).toEqual({
        key: "day:31",
        label: "Monthly on day 31",
        pattern: { kind: "dayOfMonth", day: 31 },
      });
    });

    it("snaps weekly start date forward when it falls outside selected weekdays", () => {
      // 2026-12-26 is Saturday (6); selected Mon (1) & Wed (3) -> snaps to Mon Dec 28
      expect(snapStartDateToWeekdays("2026-12-26", [1, 3])).toBe("2026-12-28");
      // Already on Monday -> unchanged
      expect(snapStartDateToWeekdays("2026-12-28", [1, 3])).toBe("2026-12-28");
    });

    it("compares recurrence rules structurally regardless of property order", () => {
      const a: TaskRecurrence = {
        interval: 1,
        frequency: "week",
        weekdays: [1, 5],
        end: { kind: "afterCount", count: 4 },
        completedCount: 1,
      };
      const b: TaskRecurrence = {
        completedCount: 1,
        end: { count: 4, kind: "afterCount" },
        weekdays: [1, 5],
        frequency: "week",
        interval: 1,
      };
      expect(areRecurrencesEqual(a, b)).toBe(true);
      expect(areRecurrencesEqual(a, { ...b, weekdays: [1, 4] })).toBe(false);
    });
  });
});
