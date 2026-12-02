import { healthDateKey } from "@/features/health/lib/healthMetrics";
import { emotionOptionFromScore } from "@/features/emotion/utils/emotion-calendar.utils";
import type { DailyMetrics } from "../components/DailyMetricsTable";

export type ProgressMetricKey = "emotion" | "steps" | "sleep" | "exercise" | "stress";
export const progressMetrics: { key: ProgressMetricKey; label: string; unit: string; color: string }[] = [
  { key: "emotion", label: "Cảm xúc", unit: "điểm", color: "text-emerald-700" },
  { key: "steps", label: "Bước chân", unit: "bước", color: "text-brand-700" },
  { key: "sleep", label: "Giấc ngủ", unit: "giờ", color: "text-violet-700" },
  { key: "exercise", label: "Vận động", unit: "phút", color: "text-amber-700" },
  { key: "stress", label: "Căng thẳng AI", unit: "điểm", color: "text-rose-700" },
];

export const chartNumber = (value: number, digits = 1) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(value);
export const chartDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

function metricValue(item: DailyMetrics | undefined, key: ProgressMetricKey): number | null {
  if (!item) return null;
  const value = key === "emotion" ? (item.emotion?.count ? item.emotion.averageScore : null)
    : key === "stress" ? item.stress?.stressScore : item[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function buildProgressChart(rows: [string, DailyMetrics][], days = 28, endDate = healthDateKey(new Date())) {
  const byDate = new Map(rows);
  const end = Date.parse(`${endDate}T12:00:00+07:00`);
  const dates = Array.from({ length: days }, (_, index) => healthDateKey(new Date(end - (days - index - 1) * 86_400_000)));
  const series = progressMetrics.map((metric) => {
    const values = dates.map((date) => metricValue(byDate.get(date), metric.key));
    const observed = values.filter((value): value is number => value !== null);
    const step = metric.key === "steps" ? 1000 : metric.key === "exercise" ? 10 : 1;
    const min = metric.key === "emotion" ? -2 : metric.key === "stress" ? 1 : 0;
    const max = metric.key === "emotion" ? 2 : metric.key === "stress" ? 5 : Math.max(step, Math.ceil(Math.max(0, ...observed) / step) * step);
    return { ...metric, values, min, max, count: observed.length };
  });
  return { dates, series };
}

// Break the line at missing days; a missing measurement is never plotted as zero.
export function lineSegments(values: (number | null)[], x: (index: number) => number, y: (value: number) => number) {
  const segments: string[] = [];
  let points: string[] = [];
  values.forEach((value, index) => {
    if (value === null) {
      if (points.length) segments.push(points.join(" "));
      points = [];
    } else points.push(`${x(index)},${y(value)}`);
  });
  if (points.length) segments.push(points.join(" "));
  return segments;
}

export function metricDisplay(key: ProgressMetricKey, value: number | null) {
  if (value === null) return "Chưa có dữ liệu";
  if (key === "emotion") return emotionOptionFromScore(value)?.label ?? "Chưa xác định";
  if (key === "stress") return ({ 1: "Căng thẳng rất thấp", 2: "Căng thẳng thấp", 3: "Căng thẳng trung bình", 4: "Căng thẳng cao", 5: "Căng thẳng rất cao" } as Record<number, string>)[value] ?? "Chưa xác định";
  return `${chartNumber(value)} ${progressMetrics.find((metric) => metric.key === key)!.unit}`;
}
