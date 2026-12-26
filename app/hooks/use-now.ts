import { useEffect, useState } from "react";

/**
 * Returns a Date that updates on each minute boundary (and when returning to a visible tab)
 * so "Today"/"Tomorrow" labels and time-based overdue highlights stay accurate over time.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeoutId: number | undefined;

    const scheduleNextMinute = () => {
      const current = new Date();
      const msUntilNextMinute =
        60_000 - (current.getSeconds() * 1000 + current.getMilliseconds()) + 50;
      timeoutId = window.setTimeout(() => {
        setNow(new Date());
        scheduleNextMinute();
      }, msUntilNextMinute);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
        setNow(new Date());
        scheduleNextMinute();
      }
    };

    scheduleNextMinute();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return now;
}
