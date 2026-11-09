import { assessmentApi } from "@/features/assessment/api/assessment.api";
import { carePlanApi, type CarePlan } from "@/features/care-plan/api/carePlan.api";
import { emotionApi } from "@/features/emotion/api/emotion.api";
import { healthApi } from "@/features/health/api/health.api";
import type { HealthMetricType } from "@/features/health/types/health.types";
import { httpClient } from "@/shared";

export type StressPrediction = {
  id: string; featureDate: string; stressScore: number; relativeLevel: "BELOW_NORMAL" | "NORMAL" | "ABOVE_NORMAL";
  confidence: number; modelVersion: string; alertLevel: string;
};

const metricTypes: HealthMetricType[] = ["STEP_COUNT", "SLEEP_SESSION", "EXERCISE_SESSION"];

function range(daysAgo: number, length: number) {
  const to = new Date();
  to.setDate(to.getDate() - daysAgo);
  const from = new Date(to);
  from.setDate(from.getDate() - length);
  return { from: from.toISOString(), to: to.toISOString() };
}

async function optionalCarePlans(): Promise<CarePlan[]> {
  try { return (await carePlanApi.list()).filter((plan) => plan.status === "ACTIVE"); } catch { return []; }
}

export const progressApi = {
  async get() {
    const current = range(0, 7);
    const previous = range(7, 7);
    const daily = range(0, 28);
    const assessmentRange = range(0, 90);
    const [currentEmotion, previousEmotion, dailyEmotion, currentHealth, previousHealth, dailyHealth, assessments, carePlans, stressPredictions] = await Promise.all([
      emotionApi.trends(current.from, current.to), emotionApi.trends(previous.from, previous.to),
      emotionApi.trends(daily.from, daily.to),
      Promise.all(metricTypes.map(async (type) => [type, await healthApi.trends(type, current.from, current.to)] as const)),
      Promise.all(metricTypes.map(async (type) => [type, await healthApi.trends(type, previous.from, previous.to)] as const)),
      Promise.all(metricTypes.map(async (type) => [type, await healthApi.trends(type, daily.from, daily.to)] as const)),
      assessmentApi.history(assessmentRange.from, assessmentRange.to), optionalCarePlans(),
      httpClient.get<StressPrediction[]>("/api/v1/health-metrics/stress-predictions", { params: { days: 28 } }).then(({ data }) => data).catch(() => []),
    ]);
    return { currentEmotion, previousEmotion, dailyEmotion, currentHealth: Object.fromEntries(currentHealth), previousHealth: Object.fromEntries(previousHealth), dailyHealth: Object.fromEntries(dailyHealth), latestAssessment: assessments.items[0] ?? null, carePlans, stressPredictions };
  },
};
