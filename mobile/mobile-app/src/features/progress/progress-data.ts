import type { HealthTrendPoint } from '@/features/health/health.types';
import type { ProgressData } from './progress.service';

export type MetricKey = 'emotion' | 'steps' | 'sleep' | 'exercise' | 'stress';
export type DailyProgress = { date: string; emotion: number | null; steps: number | null; sleep: number | null; exercise: number | null; stress: number | null; checkIns: number };
export const metricLabels: Record<MetricKey, string> = { emotion: 'Cảm xúc', steps: 'Bước chân', sleep: 'Giấc ngủ', exercise: 'Vận động', stress: 'Căng thẳng AI' };
export const metricUnits: Record<MetricKey, string> = { emotion: 'điểm', steps: 'bước', sleep: 'giờ', exercise: 'phút', stress: 'điểm' };
const DAY = 86_400_000;
export const formatNumber = (value: number, digits = 1) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(value);
// API daily buckets use Vietnam time, independently of the phone's timezone.
export function progressDateKey(value: string | Date) {
  return new Date(new Date(value).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}
export function progressRange(days: number, daysAgo = 0, now = new Date()) {
  const to = Date.parse(`${progressDateKey(now)}T00:00:00+07:00`) + (1 - daysAgo) * DAY;
  return { from: new Date(to - days * DAY).toISOString(), to: new Date(to).toISOString() };
}
export function displayDate(date: string, weekday = false) {
  return new Date(`${date}T12:00:00+07:00`).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', ...(weekday ? { weekday: 'long' as const } : {}) });
}
export function healthValue(point: HealthTrendPoint): number | null {
  if (point.count <= 0 || !Number.isFinite(point.value)) return null;
  if (point.metricType === 'SLEEP_SESSION' || point.metricType === 'EXERCISE_SESSION') {
    const hours = point.unit === 'min' ? point.value / 60 : point.unit === 's' ? point.value / 3600 : point.unit === 'h' ? point.value : null;
    return hours === null ? null : point.metricType === 'SLEEP_SESSION' ? hours : hours * 60;
  }
  return point.value;
}
export function totalHealth(points: HealthTrendPoint[] = []) {
  const values = points.map(healthValue).filter((value): value is number => value !== null);
  return values.length ? values.reduce((sum, value) => sum + value, 0) : null;
}
export function buildDailyProgress(data: ProgressData | null, days = 28, endDate = progressDateKey(new Date())): DailyProgress[] {
  const end = Date.parse(`${endDate}T12:00:00+07:00`);
  const rows = Array.from({ length: days }, (_, i): DailyProgress => ({ date: progressDateKey(new Date(end - (days - i - 1) * DAY)), emotion: null, steps: null, sleep: null, exercise: null, stress: null, checkIns: 0 }));
  const byDate = new Map(rows.map((row) => [row.date, row]));
  data?.dailyEmotion.forEach((point) => {
    const row = byDate.get(progressDateKey(point.periodStart));
    if (row && point.count > 0 && point.averageScore !== null && Number.isFinite(point.averageScore)) { row.emotion = point.averageScore; row.checkIns = point.count; }
  });
  for (const [metric, key] of [['STEP_COUNT', 'steps'], ['SLEEP_SESSION', 'sleep'], ['EXERCISE_SESSION', 'exercise']] as const) {
    data?.dailyHealth[metric]?.forEach((point) => { const row = byDate.get(progressDateKey(point.periodStart)); if (row) row[key] = healthValue(point); });
  }
  data?.stressPredictions.forEach((point) => {
    const row = byDate.get(point.featureDate);
    if (row && Number.isInteger(point.stressScore) && point.stressScore >= 1 && point.stressScore <= 5) row.stress = point.stressScore;
  });
  return rows;
}
export function metricDomain(key: MetricKey, rows: DailyProgress[]) {
  if (key === 'emotion') return { min: -2, max: 2 };
  if (key === 'stress') return { min: 1, max: 5 };
  const step = key === 'steps' ? 1000 : key === 'exercise' ? 10 : 1;
  return { min: 0, max: Math.max(step, Math.ceil(Math.max(0, ...rows.map((row) => row[key] ?? 0)) / step) * step) };
}
export function toggleMetric(selected: MetricKey[], key: MetricKey): MetricKey[] {
  return selected.includes(key) ? selected.filter((item) => item !== key) : selected.length < 2 ? [...selected, key] : selected;
}
export function stressText(value: number | null) {
  return value === null ? 'Chưa có dự đoán' : ({ 1: 'Căng thẳng rất thấp', 2: 'Căng thẳng thấp', 3: 'Căng thẳng trung bình', 4: 'Căng thẳng cao', 5: 'Căng thẳng rất cao' } as Record<number, string>)[value] ?? 'Chưa xác định';
}
