// Local visual fixture only; never imported by a production route.
import { ScrollView } from 'react-native';
import { colors } from '@/theme/tokens';
import { buildDailyProgress } from './progress-data';
import { ProgressOverview } from './progress-overview';
import type { ProgressData } from './progress.service';
import type { HealthTrendPoint } from '@/features/health/health.types';

export function progressFixture(): ProgressData {
  const dates = buildDailyProgress(null).map((row) => row.date);
  const health = (metricType: HealthTrendPoint['metricType'], unit: string, value: (index: number) => number): HealthTrendPoint[] => dates.map((date, index) => ({ periodStart: new Date(`${date}T00:00:00+07:00`).toISOString(), periodEnd: `${date}T23:59:59+07:00`, value: value(index), count: index === 17 ? 0 : 1, minimumValue: 0, maximumValue: 0, metricType, unit, aggregation: 'SUM' }));
  const dailyHealth = { STEP_COUNT: health('STEP_COUNT', 'count', (i) => 4200 + i % 5 * 1100), SLEEP_SESSION: health('SLEEP_SESSION', 'min', (i) => 360 + i % 4 * 25), EXERCISE_SESSION: health('EXERCISE_SESSION', 'min', (i) => i % 4 * 15) };
  const dailyEmotion = dates.map((date, index) => ({ periodStart: `${date}T00:00:00+07:00`, periodEnd: `${date}T23:59:59+07:00`, averageScore: index % 7 === 0 ? null : [-1, 0, .5, 1, 2][index % 5], count: index % 7 === 0 ? 0 : 2, mappingVersion: 'v1' }));
  return { currentCheckIns: 12, previousCheckIns: 10, emotionTrends: dailyEmotion.slice(-7), dailyEmotion, dailyHealth, currentHealth: Object.fromEntries(Object.entries(dailyHealth).map(([key, values]) => [key, values.slice(-7)])), previousHealth: {}, latestAssessment: null, carePlans: [], latestStressPrediction: null, stressPredictions: dates.slice(0, -1).map((featureDate, i) => ({ id: `preview-${i}`, featureDate, stressScore: [2, 3, 2, 1, 2][i % 5], alertLevel: 'INFORMATIONAL', confidence: .7, relativeLevel: 'BELOW_NORMAL', modelVersion: 'preview', notificationRequired: false, notifiedAt: null })) };
}
export function ProgressOverviewPreview({ state = 'ready' }: { state?: string }) {
  const data = state === 'loading' || state === 'error' ? null : state === 'empty' ? { ...progressFixture(), currentCheckIns: 0, previousCheckIns: 0, dailyEmotion: [], dailyHealth: {}, currentHealth: {}, stressPredictions: [] } : progressFixture();
  return <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ width: '100%', maxWidth: 768, alignSelf: 'center' }}><ProgressOverview data={data} loading={state === 'loading'} error={state === 'error' || state === 'stale'} onRetry={() => {}} onViewJournal={() => {}} onViewHealth={() => {}} onViewPlans={() => {}} /></ScrollView>;
}
