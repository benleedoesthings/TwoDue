import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type ChevronProps, type DayPickerProps } from "react-day-picker";
import { cn } from "cn";
import { buttonVariants } from "~/components/ui/button";

export type CalendarProps = DayPickerProps;

function CalendarChevron({ orientation, className }: ChevronProps) {
  if (orientation === "left") {
    return <ChevronLeft className={cn("h-4 w-4", className)} />;
  }
  if (orientation === "right") {
    return <ChevronRight className={cn("h-4 w-4", className)} />;
  }
  return <ChevronDown className={cn("h-4 w-4", className)} />;
}

const CALENDAR_COMPONENTS = {
  Chevron: CalendarChevron,
};

function Calendar({
  className,
  classNames,
  components,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("w-full select-none p-1", className)}
      classNames={{
        root: "w-full",
        months: "relative flex flex-col gap-3",
        month: "flex w-full flex-col gap-2",
        month_caption:
          "pointer-events-none relative flex h-8 items-center justify-center px-8",
        caption_label: "text-sm font-medium text-foreground",
        nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex h-8 items-center justify-between",
        button_previous: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "pointer-events-auto rounded-full text-muted-foreground hover:text-foreground",
        ),
        button_next: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "pointer-events-auto rounded-full text-muted-foreground hover:text-foreground",
        ),
        month_grid: "w-full border-collapse",
        weekdays: "grid grid-cols-7",
        weekday:
          "flex h-8 items-center justify-center text-[11px] font-medium text-muted-foreground",
        weeks: "flex flex-col gap-0.5",
        week: "grid grid-cols-7",
        day: "group/day relative flex items-center justify-center p-0 text-center",
        day_button: cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium text-foreground transition-colors",
          "hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "group-data-[today=true]/day:bg-accent/70 group-data-[today=true]/day:font-semibold group-data-[today=true]/day:text-accent-foreground",
          "group-data-[selected=true]/day:bg-primary group-data-[selected=true]/day:font-semibold group-data-[selected=true]/day:text-primary-foreground group-data-[selected=true]/day:hover:bg-primary/90",
          "group-data-[outside=true]/day:text-muted-foreground/45",
          "group-data-[disabled=true]/day:pointer-events-none group-data-[disabled=true]/day:text-muted-foreground/30",
        ),
        today: "",
        selected: "",
        outside: "",
        disabled: "",
        hidden: "invisible",
        ...classNames,
      }}
      components={components ? { ...CALENDAR_COMPONENTS, ...components } : CALENDAR_COMPONENTS}
      {...props}
    />
  );
}

export { Calendar };
