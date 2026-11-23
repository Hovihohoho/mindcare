import { assessmentApi } from "@/features/assessment/api/assessment.api";
import { carePlanApi, type CarePlan } from "@/features/care-plan/api/carePlan.api";
import { emotionApi } from "@/features/emotion/api/emotion.api";
import { healthApi } from "@/features/health/api/health.api";
import type { HealthMetricType } from "@/features/health/types/health.types";
import { healthDateRange } from "@/features/health/lib/healthMetrics";

const metricTypes: HealthMetricType[] = ["STEP_COUNT", "SLEEP_SESSION", "EXERCISE_SESSION"];

async function optionalCarePlans(): Promise<CarePlan[]> {
  try { return (await carePlanApi.list()).filter((plan) => plan.status === "ACTIVE"); } catch { return []; }
}

export const progressApi = {
  async get() {
    const now = new Date();
    const current = healthDateRange(7, 0, now);
    const previous = healthDateRange(7, 7, now);
    const daily = healthDateRange(28, 0, now);
    const assessmentRange = healthDateRange(90, 0, now);
    const [currentEmotion, previousEmotion, dailyEmotion, currentHealth, previousHealth, dailyHealth, assessments, carePlans] = await Promise.all([
      emotionApi.trends(current.from, current.to), emotionApi.trends(previous.from, previous.to),
      emotionApi.trends(daily.from, daily.to),
      Promise.all(metricTypes.map(async (type) => [type, await healthApi.trends(type, current.from, current.to)] as const)),
      Promise.all(metricTypes.map(async (type) => [type, await healthApi.trends(type, previous.from, previous.to)] as const)),
      Promise.all(metricTypes.map(async (type) => [type, await healthApi.trends(type, daily.from, daily.to)] as const)),
      assessmentApi.history(assessmentRange.from, assessmentRange.to), optionalCarePlans(),
    ]);
    return { currentEmotion, previousEmotion, dailyEmotion, currentHealth: Object.fromEntries(currentHealth), previousHealth: Object.fromEntries(previousHealth), dailyHealth: Object.fromEntries(dailyHealth), latestAssessment: assessments.items[0] ?? null, carePlans };
  },
};
