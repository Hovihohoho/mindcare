import type { HealthMetricType, HealthTrendPoint } from "../types/health.types";

export const healthTimezone = "Asia/Ho_Chi_Minh";

export function healthDateKey(value: string | Date) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: healthTimezone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

// Include today and the preceding calendar days in the same Vietnam time window.
export function healthDateRange(days: number, daysAgo = 0, now = new Date()) {
  const midnight = Date.parse(`${healthDateKey(now)}T00:00:00+07:00`);
  const to = midnight + (1 - daysAgo) * 86_400_000;
  return { from: new Date(to - days * 86_400_000).toISOString(), to: new Date(to).toISOString() };
}

export function healthDisplayValue(type: HealthMetricType, value: number, unit: string) {
  if (type !== "SLEEP_SESSION" && type !== "EXERCISE_SESSION") return value;
  const hours = unit === "min" ? value / 60 : unit === "s" ? value / 3_600 : value;
  return type === "EXERCISE_SESSION" ? hours * 60 : hours;
}

export function healthMetricValue(type: HealthMetricType, points: HealthTrendPoint[] = []) {
  const observed = points.filter((point) => point.count > 0);
  if (!observed.length) return null;
  if (type === "HEART_RATE" || type === "SPO2") {
    const count = observed.reduce((sum, point) => sum + point.count, 0);
    return observed.reduce((sum, point) => sum + point.value * point.count, 0) / count;
  }
  return observed.reduce((sum, point) => sum + healthDisplayValue(type, point.value, point.unit), 0);
}
