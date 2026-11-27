export type Period = "week" | "month" | "year";

export function getPeriodFileSlug(period: Period, range: PeriodRange): string {
  const y = range.rangeStart.getFullYear();
  if (period === "year") return `${y}`;
  const m = String(range.rangeStart.getMonth() + 1).padStart(2, "0");
  if (period === "month") return `${y}-${m}`;
  const d = String(range.rangeStart.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export type PeriodBucket = {
  label: string;
  start: Date;
  end: Date;
};

export type PeriodRange = {
  label: string;
  rangeStart: Date;
  rangeEnd: Date;
  buckets: PeriodBucket[];
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return d;
}

export function getPeriodRange(period: Period, now: Date = new Date()): PeriodRange {
  if (period === "week") {
    const rangeStart = startOfWeek(now);
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setDate(rangeEnd.getDate() + 7);

    const buckets: PeriodBucket[] = Array.from({ length: 7 }, (_, i) => {
      const start = new Date(rangeStart);
      start.setDate(start.getDate() + i);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return { label: WEEKDAY_NAMES[i], start, end };
    });

    return {
      label: `Week of ${rangeStart.getDate()} ${MONTH_NAMES[rangeStart.getMonth()]}`,
      rangeStart,
      rangeEnd,
      buckets,
    };
  }

  if (period === "month") {
    const rangeStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const rangeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const buckets: PeriodBucket[] = [];
    let cursor = new Date(rangeStart);
    let week = 1;
    while (cursor < rangeEnd) {
      const start = new Date(cursor);
      const end = new Date(cursor);
      end.setDate(end.getDate() + 7);
      buckets.push({ label: `Wk ${week}`, start, end: end > rangeEnd ? rangeEnd : end });
      cursor = end;
      week += 1;
    }

    return {
      label: `${MONTH_NAMES[rangeStart.getMonth()]} ${rangeStart.getFullYear()}`,
      rangeStart,
      rangeEnd,
      buckets,
    };
  }

  const rangeStart = new Date(now.getFullYear(), 0, 1);
  const rangeEnd = new Date(now.getFullYear() + 1, 0, 1);

  const buckets: PeriodBucket[] = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(now.getFullYear(), i, 1);
    const end = new Date(now.getFullYear(), i + 1, 1);
    return { label: MONTH_NAMES[i], start, end };
  });

  return {
    label: `${rangeStart.getFullYear()}`,
    rangeStart,
    rangeEnd,
    buckets,
  };
}

/** The immediately-preceding period of the same length, for period-over-period deltas. */
export function getPreviousPeriodRange(period: Period, now: Date = new Date()): PeriodRange {
  const current = getPeriodRange(period, now);
  if (period === "week") {
    const prevNow = new Date(current.rangeStart);
    prevNow.setDate(prevNow.getDate() - 1);
    return getPeriodRange(period, prevNow);
  }
  if (period === "month") {
    const prevNow = new Date(current.rangeStart.getFullYear(), current.rangeStart.getMonth() - 1, 1);
    return getPeriodRange(period, prevNow);
  }
  const prevNow = new Date(current.rangeStart.getFullYear() - 1, 0, 1);
  return getPeriodRange(period, prevNow);
}
