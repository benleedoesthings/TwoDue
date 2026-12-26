import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar as CalendarIcon, Clock, Repeat, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  TIME_PRESETS,
  WEEKDAY_FULL,
  WEEKDAY_INITIAL,
  formatLocalDate,
  formatShortDateLabel,
  formatTimeLabel,
  getDefaultEndDate,
  getMonthlyPatternOptions,
  getOffsetLocalDate,
  parseLocalDate,
  parseTimeInput,
  sanitizeRecurrence,
  serializeMonthlyPattern,
  snapStartDateToWeekdays,
} from "~/lib/recurrence";
import { cn } from "~/lib/utils";
import type {
  MonthlyPattern,
  RecurrenceEnd,
  RecurrenceFrequency,
  TaskRecurrence,
  Weekday,
} from "~/types/todo";

export interface TaskScheduleValue {
  dueDate?: string;
  dueTime?: string;
  recurrence?: TaskRecurrence;
}

export interface TaskScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  finalFocusRef?: React.RefObject<HTMLElement | null>;
  initialDueDate?: string;
  initialDueTime?: string;
  initialRecurrence?: TaskRecurrence;
  onConfirm: (value: TaskScheduleValue) => void;
}

const WEEKDAY_ORDER: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const DEFAULT_TIME_PRESET_INDEX = TIME_PRESETS.findIndex((p) => p.value === "09:00");

interface ScheduleFormProps {
  initialDueDate?: string;
  initialDueTime?: string;
  initialRecurrence?: TaskRecurrence;
  onConfirm: (value: TaskScheduleValue) => void;
  onCancel: () => void;
}

function ScheduleForm({
  initialDueDate,
  initialDueTime,
  initialRecurrence,
  onConfirm,
  onCancel,
}: ScheduleFormProps) {
  const initialBaseDate =
    initialDueDate && parseLocalDate(initialDueDate)
      ? initialDueDate
      : getOffsetLocalDate(0);
  const initialParsedBase = parseLocalDate(initialBaseDate) ?? new Date();
  const sanitizedInitial = initialRecurrence
    ? sanitizeRecurrence(initialRecurrence, initialBaseDate)
    : undefined;
  const initialEndDate =
    sanitizedInitial?.end.kind === "onDate"
      ? sanitizedInitial.end.date
      : getDefaultEndDate(initialBaseDate);

  const [selectedDate, setSelectedDate] = useState<string>(initialBaseDate);
  const [calendarMonth, setCalendarMonth] = useState<Date>(initialParsedBase);
  const [dueTime, setDueTime] = useState<string>(initialDueTime ?? "");
  const [timeText, setTimeText] = useState<string>(
    initialDueTime ? formatTimeLabel(initialDueTime) : "",
  );
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [highlightedTimeIdx, setHighlightedTimeIdx] = useState<number>(() => {
    const idx = initialDueTime
      ? TIME_PRESETS.findIndex((p) => p.value === initialDueTime)
      : -1;
    return idx >= 0 ? idx : Math.max(0, DEFAULT_TIME_PRESET_INDEX);
  });
  const [timeError, setTimeError] = useState(false);

  const [repeatEnabled, setRepeatEnabled] = useState(Boolean(sanitizedInitial));
  const [intervalStr, setIntervalStr] = useState(
    String(sanitizedInitial?.interval ?? 1),
  );
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    sanitizedInitial?.frequency ?? "day",
  );
  const [weekdays, setWeekdays] = useState<Weekday[]>(
    sanitizedInitial?.weekdays ?? [initialParsedBase.getDay() as Weekday],
  );
  const [weekdaysCustomized, setWeekdaysCustomized] = useState(
    Boolean(sanitizedInitial?.weekdays?.length),
  );
  const [monthlyPattern, setMonthlyPattern] = useState<MonthlyPattern>(
    sanitizedInitial?.monthly ?? {
      kind: "dayOfMonth",
      day: initialParsedBase.getDate(),
    },
  );
  const [endKind, setEndKind] = useState<RecurrenceEnd["kind"]>(
    sanitizedInitial?.end.kind ?? "never",
  );
  const [endDate, setEndDate] = useState<string>(initialEndDate);
  const [endCalendarOpen, setEndCalendarOpen] = useState(false);
  const [endCalendarMonth, setEndCalendarMonth] = useState<Date>(
    () => parseLocalDate(initialEndDate) ?? initialParsedBase,
  );
  const [endCountStr, setEndCountStr] = useState<string>(
    String(
      sanitizedInitial?.end.kind === "afterCount"
        ? sanitizedInitial.end.count
        : 13,
    ),
  );

  const timeInputRef = useRef<HTMLInputElement | null>(null);
  const timeContainerRef = useRef<HTMLDivElement | null>(null);
  const timeListRef = useRef<HTMLDivElement | null>(null);

  // Close time dropdown when clicking outside the time control
  useEffect(() => {
    if (!timeMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!timeContainerRef.current?.contains(e.target as Node)) {
        setTimeMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [timeMenuOpen]);

  // Scroll highlighted time preset into view when opening or arrowing through options
  useEffect(() => {
    if (!timeMenuOpen || !timeListRef.current) return;
    const preset = TIME_PRESETS[highlightedTimeIdx];
    if (!preset) return;
    const targetEl = timeListRef.current.querySelector<HTMLElement>(
      `[data-time="${preset.value}"]`,
    );
    if (targetEl && typeof targetEl.scrollIntoView === "function") {
      targetEl.scrollIntoView({ block: "nearest" });
    }
  }, [timeMenuOpen, highlightedTimeIdx]);

  const selectedDateObj = useMemo(
    () => parseLocalDate(selectedDate) ?? new Date(),
    [selectedDate],
  );
  const endDateObj = useMemo(() => parseLocalDate(endDate) ?? undefined, [endDate]);

  const monthlyOptions = useMemo(
    () => getMonthlyPatternOptions(selectedDate, monthlyPattern),
    [selectedDate, monthlyPattern],
  );

  const activeMonthlyKey = useMemo(() => {
    const serialized = serializeMonthlyPattern(monthlyPattern);
    if (monthlyOptions.some((o) => o.key === serialized)) {
      return serialized;
    }
    return monthlyOptions[0]?.key ?? "day:1";
  }, [monthlyOptions, monthlyPattern]);

  const parsedInterval = Math.max(1, Math.min(999, Number.parseInt(intervalStr, 10) || 1));
  const completedCount = sanitizedInitial?.completedCount ?? 0;
  const minAfterCount = Math.max(1, completedCount + 1);
  const parsedEndCount = Math.max(
    minAfterCount,
    Math.min(999, Number.parseInt(endCountStr, 10) || minAfterCount),
  );

  const openTimeMenu = () => {
    const idx = dueTime
      ? TIME_PRESETS.findIndex((p) => p.value === dueTime)
      : -1;
    setHighlightedTimeIdx(idx >= 0 ? idx : Math.max(0, DEFAULT_TIME_PRESET_INDEX));
    setTimeMenuOpen(true);
  };

  const selectTimePreset = (value: string, label: string) => {
    setDueTime(value);
    setTimeText(label);
    setTimeError(false);
    setTimeMenuOpen(false);
  };

  const handleSelectStartDate = (date: Date | undefined) => {
    if (!date) return;
    const nextDateStr = formatLocalDate(date);
    setSelectedDate(nextDateStr);
    setCalendarMonth(date);

    if (!weekdaysCustomized) {
      setWeekdays([date.getDay() as Weekday]);
    }

    const nextOptions = getMonthlyPatternOptions(nextDateStr);
    if (monthlyPattern.kind === "dayOfMonth") {
      setMonthlyPattern({ kind: "dayOfMonth", day: date.getDate() });
    } else {
      const nthOption =
        nextOptions.find((o) => o.pattern.kind === "nthWeekday") ?? nextOptions[0];
      if (nthOption) setMonthlyPattern(nthOption.pattern);
    }

    if (endDate < nextDateStr) {
      setEndDate(nextDateStr);
      setEndCalendarMonth(date);
    }
  };

  const commitTimeText = (): { ok: boolean; value?: string } => {
    const trimmed = timeText.trim();
    if (!trimmed) {
      setDueTime("");
      setTimeError(false);
      return { ok: true, value: undefined };
    }
    const parsed = parseTimeInput(trimmed);
    if (!parsed) {
      setTimeError(true);
      return { ok: false };
    }
    setDueTime(parsed);
    setTimeText(formatTimeLabel(parsed));
    setTimeError(false);
    return { ok: true, value: parsed };
  };

  const handleToggleWeekday = (day: Weekday) => {
    setWeekdaysCustomized(true);
    setWeekdays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const handleConfirm = () => {
    const timeResult = commitTimeText();
    if (!timeResult.ok) {
      timeInputRef.current?.focus();
      return;
    }

    let effectiveDueDate = selectedDate;
    let nextRecurrence: TaskRecurrence | undefined;
    if (repeatEnabled) {
      if (frequency === "week" && weekdays.length > 0) {
        effectiveDueDate = snapStartDateToWeekdays(selectedDate, weekdays);
      }

      let end: RecurrenceEnd;
      if (endKind === "onDate") {
        end = {
          kind: "onDate",
          date: endDate < effectiveDueDate ? effectiveDueDate : endDate,
        };
      } else if (endKind === "afterCount") {
        end = { kind: "afterCount", count: parsedEndCount };
      } else {
        end = { kind: "never" };
      }

      const selectedMonthly =
        monthlyOptions.find((o) => o.key === activeMonthlyKey)?.pattern ??
        monthlyOptions[0]?.pattern;

      nextRecurrence = sanitizeRecurrence(
        {
          interval: parsedInterval,
          frequency,
          weekdays: frequency === "week" ? weekdays : undefined,
          monthly: frequency === "month" ? selectedMonthly : undefined,
          end,
          completedCount,
        },
        effectiveDueDate,
      );
    }

    onConfirm({
      dueDate: effectiveDueDate,
      dueTime: timeResult.value,
      recurrence: nextRecurrence,
    });
  };

  const handleClear = () => {
    onConfirm({ dueDate: undefined, dueTime: undefined, recurrence: undefined });
  };

  const frequencyLabels: Record<RecurrenceFrequency, string> = {
    day: parsedInterval === 1 ? "day" : "days",
    week: parsedInterval === 1 ? "week" : "weeks",
    month: parsedInterval === 1 ? "month" : "months",
  };

  const hasInitialSchedule = Boolean(initialDueDate || initialDueTime || initialRecurrence);
  const activeOptionId = timeMenuOpen
    ? `time-option-${TIME_PRESETS[highlightedTimeIdx]?.value ?? ""}`
    : undefined;

  return (
    <>
      <DialogHeader className="shrink-0">
        <DialogTitle>Date &amp; repeat</DialogTitle>
      </DialogHeader>

      <div className="-mx-4 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-1">
        {/* 1. Calendar (react-day-picker) */}
        <div className="rounded-xl border border-border/70 bg-background/60 p-1.5">
          <Calendar
            mode="single"
            selected={selectedDateObj}
            month={calendarMonth}
            onMonthChange={setCalendarMonth}
            onSelect={handleSelectStartDate}
          />
        </div>

        {/* 2. Optional Time Picker */}
        <div ref={timeContainerRef} className="relative flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="relative flex-1">
              <input
                ref={timeInputRef}
                type="text"
                role="combobox"
                aria-expanded={timeMenuOpen}
                aria-controls="due-time-options"
                aria-activedescendant={activeOptionId}
                aria-autocomplete="list"
                value={timeText}
                placeholder="Set time"
                aria-label="Due time"
                aria-invalid={timeError || undefined}
                onFocus={openTimeMenu}
                onClick={openTimeMenu}
                onChange={(e) => {
                  setTimeText(e.target.value);
                  setTimeError(false);
                }}
                onBlur={() => {
                  window.setTimeout(() => {
                    if (!timeContainerRef.current?.contains(document.activeElement)) {
                      commitTimeText();
                      setTimeMenuOpen(false);
                    }
                  }, 0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    if (!timeMenuOpen) {
                      openTimeMenu();
                    } else {
                      setHighlightedTimeIdx((prev) => (prev + 1) % TIME_PRESETS.length);
                    }
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (!timeMenuOpen) {
                      openTimeMenu();
                    } else {
                      setHighlightedTimeIdx(
                        (prev) => (prev - 1 + TIME_PRESETS.length) % TIME_PRESETS.length,
                      );
                    }
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (timeMenuOpen && !timeText.trim()) {
                      const preset = TIME_PRESETS[highlightedTimeIdx];
                      if (preset) selectTimePreset(preset.value, preset.label);
                    } else if (
                      timeMenuOpen &&
                      TIME_PRESETS[highlightedTimeIdx]?.value === dueTime
                    ) {
                      setTimeMenuOpen(false);
                    } else if (
                      timeMenuOpen &&
                      timeText.trim() === (dueTime ? formatTimeLabel(dueTime) : "")
                    ) {
                      const preset = TIME_PRESETS[highlightedTimeIdx];
                      if (preset) selectTimePreset(preset.value, preset.label);
                    } else {
                      commitTimeText();
                      setTimeMenuOpen(false);
                    }
                  } else if (e.key === "Escape" && timeMenuOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    setTimeMenuOpen(false);
                  }
                }}
                className={cn(
                  "h-9 w-full rounded-lg border bg-background px-3 pr-8 text-sm text-foreground placeholder:text-muted-foreground transition-colors outline-none focus:border-ring focus:ring-3 focus:ring-ring/40 dark:bg-input/30",
                  timeError ? "border-destructive" : "border-input",
                )}
              />
              {timeText && (
                <button
                  type="button"
                  aria-label="Clear time"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setDueTime("");
                    setTimeText("");
                    setTimeError(false);
                    setTimeMenuOpen(false);
                  }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {timeMenuOpen && (
                <div
                  id="due-time-options"
                  ref={timeListRef}
                  role="listbox"
                  aria-label="Time options"
                  className="absolute right-0 left-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md"
                >
                  {TIME_PRESETS.map((preset, index) => {
                    const selected = dueTime === preset.value;
                    const highlighted = index === highlightedTimeIdx;
                    return (
                      <button
                        key={preset.value}
                        id={`time-option-${preset.value}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        data-time={preset.value}
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setHighlightedTimeIdx(index)}
                        onClick={() => selectTimePreset(preset.value, preset.label)}
                        className={cn(
                          "flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                          highlighted && "bg-accent text-accent-foreground",
                          selected && "font-medium text-primary",
                        )}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          {timeError && (
            <p className="pl-6.5 text-xs text-destructive">
              Enter a valid time, e.g. 9:30 AM or 14:30.
            </p>
          )}
        </div>

        {/* 3. Repeat Settings (Google Calendar / Tasks style) */}
        <div className="flex flex-col gap-3 border-t border-border/70 pt-3">
          <div className="flex items-center gap-2.5">
            <Repeat
              className={cn(
                "h-4 w-4 shrink-0",
                repeatEnabled ? "text-primary" : "text-muted-foreground",
              )}
            />
            <button
              type="button"
              aria-expanded={repeatEnabled}
              onClick={() => setRepeatEnabled((prev) => !prev)}
              className={cn(
                "flex h-9 flex-1 items-center justify-between rounded-lg border px-3 text-left text-sm font-medium transition-colors",
                repeatEnabled
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-input bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground dark:bg-input/30",
              )}
            >
              <span>{repeatEnabled ? "Repeats" : "Does not repeat"}</span>
              {repeatEnabled && <X className="h-3.5 w-3.5 opacity-80" />}
            </button>
          </div>

          {repeatEnabled && (
            <div className="flex flex-col gap-3 pl-6.5" data-testid="recurrence-settings">
              {/* Repeats every X day/week/month */}
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="recurrence-interval"
                  className="text-sm text-muted-foreground"
                >
                  Every
                </label>
                <input
                  id="recurrence-interval"
                  type="number"
                  min={1}
                  max={999}
                  value={intervalStr}
                  aria-label="Repeat interval"
                  onChange={(e) => setIntervalStr(e.target.value)}
                  onBlur={() => setIntervalStr(String(parsedInterval))}
                  className="h-8 w-16 rounded-lg border border-input bg-background px-2 text-center text-sm text-foreground outline-none focus:border-ring focus:ring-3 focus:ring-ring/40 dark:bg-input/30"
                />
                <Select
                  value={frequency}
                  onValueChange={(val) => {
                    if (val === "day" || val === "week" || val === "month") {
                      setFrequency(val);
                    }
                  }}
                >
                  <SelectTrigger aria-label="Repeat frequency" className="min-w-28 flex-1">
                    <SelectValue>{frequencyLabels[frequency]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="day">{frequencyLabels.day}</SelectItem>
                    <SelectItem value="week">{frequencyLabels.week}</SelectItem>
                    <SelectItem value="month">{frequencyLabels.month}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Weekly weekday pills */}
              {frequency === "week" && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Repeat on
                  </span>
                  <div
                    role="group"
                    aria-label="Repeat weekdays"
                    className="flex items-center justify-between gap-1"
                  >
                    {WEEKDAY_ORDER.map((day) => {
                      const active = weekdays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-label={WEEKDAY_FULL[day]}
                          aria-pressed={active}
                          onClick={() => handleToggleWeekday(day)}
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                          )}
                        >
                          {WEEKDAY_INITIAL[day]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Monthly pattern dropdown */}
              {frequency === "month" && (
                <Select
                  value={activeMonthlyKey}
                  onValueChange={(val) => {
                    const found = monthlyOptions.find((o) => o.key === val);
                    if (found) setMonthlyPattern(found.pattern);
                  }}
                >
                  <SelectTrigger aria-label="Monthly repeat pattern" className="w-full">
                    <SelectValue>
                      {monthlyOptions.find((o) => o.key === activeMonthlyKey)?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {monthlyOptions.map((option) => (
                      <SelectItem key={option.key} value={option.key}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Ends radio group */}
              <div
                role="radiogroup"
                aria-label="Recurrence ends"
                className="flex flex-col gap-2"
              >
                <span className="text-xs font-medium text-muted-foreground">Ends</span>

                {/* Never */}
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                  <input
                    type="radio"
                    name="recurrence-end"
                    value="never"
                    checked={endKind === "never"}
                    onChange={() => {
                      setEndKind("never");
                      setEndCalendarOpen(false);
                    }}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Never</span>
                </label>

                {/* On date */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2.5">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                      <input
                        type="radio"
                        name="recurrence-end"
                        value="onDate"
                        checked={endKind === "onDate"}
                        onChange={() => {
                          setEndKind("onDate");
                          if (endDate < selectedDate) {
                            const next = getDefaultEndDate(selectedDate);
                            setEndDate(next);
                            setEndCalendarMonth(parseLocalDate(next) ?? selectedDateObj);
                          }
                        }}
                        className="h-4 w-4 accent-primary"
                      />
                      <span>On</span>
                    </label>
                    <button
                      type="button"
                      aria-label="Choose end date"
                      onClick={() => {
                        setEndKind("onDate");
                        setEndCalendarOpen((prev) => !prev);
                      }}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                        endKind === "onDate"
                          ? "border-input bg-background text-foreground hover:bg-muted/50 dark:bg-input/30"
                          : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      {formatShortDateLabel(endDate)}
                    </button>
                  </div>

                  {endKind === "onDate" && endCalendarOpen && (
                    <div
                      className="rounded-xl border border-border/70 bg-background/70 p-1.5"
                      data-testid="recurrence-end-calendar"
                    >
                      <Calendar
                        mode="single"
                        selected={endDateObj}
                        month={endCalendarMonth}
                        onMonthChange={setEndCalendarMonth}
                        disabled={{ before: selectedDateObj }}
                        onSelect={(date) => {
                          if (!date) return;
                          setEndDate(formatLocalDate(date));
                          setEndCalendarMonth(date);
                          setEndCalendarOpen(false);
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* After N occurrences */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                    <input
                      type="radio"
                      name="recurrence-end"
                      value="afterCount"
                      checked={endKind === "afterCount"}
                      onChange={() => {
                        setEndKind("afterCount");
                        setEndCalendarOpen(false);
                      }}
                      className="h-4 w-4 accent-primary"
                    />
                    <span>After</span>
                  </label>
                  <input
                    type="number"
                    min={minAfterCount}
                    max={999}
                    value={endCountStr}
                    aria-label="Number of occurrences"
                    onFocus={() => {
                      setEndKind("afterCount");
                      setEndCalendarOpen(false);
                    }}
                    onChange={(e) => {
                      setEndKind("afterCount");
                      setEndCountStr(e.target.value);
                    }}
                    onBlur={() => setEndCountStr(String(parsedEndCount))}
                    className={cn(
                      "h-8 w-16 rounded-lg border px-2 text-center text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/40",
                      endKind === "afterCount"
                        ? "border-input bg-background text-foreground dark:bg-input/30"
                        : "border-border/60 bg-muted/40 text-muted-foreground",
                    )}
                  />
                  <span className="text-sm text-muted-foreground">
                    {parsedEndCount === 1 ? "occurrence" : "occurrences"}
                  </span>
                  {completedCount > 0 && endKind === "afterCount" && (
                    <span className="text-xs text-muted-foreground">
                      ({completedCount} done)
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <DialogFooter className="shrink-0 sm:justify-between">
        <div>
          {hasInitialSchedule && (
            <Button type="button" variant="ghost" onClick={handleClear}>
              Clear
            </Button>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm}>
            Done
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

export function TaskScheduleDialog({
  open,
  onOpenChange,
  onOpenChangeComplete,
  finalFocusRef,
  initialDueDate,
  initialDueTime,
  initialRecurrence,
  onConfirm,
}: TaskScheduleDialogProps) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [sessionKey, setSessionKey] = useState(0);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSessionKey((k) => k + 1);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <DialogContent
        finalFocus={finalFocusRef}
        className="flex max-h-[90dvh] flex-col gap-3 overflow-hidden sm:max-w-[380px]"
        data-testid="task-schedule-dialog"
      >
        <ScheduleForm
          key={sessionKey}
          initialDueDate={initialDueDate}
          initialDueTime={initialDueTime}
          initialRecurrence={initialRecurrence}
          onConfirm={(value) => {
            onConfirm(value);
            onOpenChange(false);
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
