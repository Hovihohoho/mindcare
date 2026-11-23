import { httpClient, type ApiResponse } from "@/shared";
import { healthDateKey, healthDateRange, healthTimezone } from "@/features/health/lib/healthMetrics";

export type StressPrediction = {
  id: string; featureDate: string; stressScore: number; relativeLevel: "BELOW_NORMAL" | "NORMAL" | "ABOVE_NORMAL";
  confidence: number; modelVersion: string; alertLevel: string;
};

interface StressFeatures {
  featureDate: string;
  featureVersion: string;
  timezone: string;
  features: (number | null)[];
  availableBaseFeatureCount: number;
}

type ModelPrediction = Pick<StressPrediction, "stressScore" | "relativeLevel" | "confidence" | "modelVersion">;

export const stressPredictionApi = {
  async history(days = 28) {
    const { data } = await httpClient.get<StressPrediction[]>("/api/v1/health-metrics/stress-predictions", { params: { days } });
    return data;
  },

  async generateMissing() {
    const history = await stressPredictionApi.history();
    const existing = new Set(history.map((item) => item.featureDate));
    const range = healthDateRange(28);
    let created = 0;
    let withoutData = 0;
    const withoutDataDates: string[] = [];
    for (let time = Date.parse(range.to) - 86_400_000; time >= Date.parse(range.from); time -= 86_400_000) {
      const date = healthDateKey(new Date(time));
      if (existing.has(date)) continue;
      const { data: features } = await httpClient.get<StressFeatures>("/api/v1/health-metrics/stress-features", {
        params: { date, timezone: healthTimezone },
      });
      if (features.availableBaseFeatureCount < 1) {
        withoutData++;
        withoutDataDates.push(date);
        continue;
      }
      const { data: response } = await httpClient.post<ApiResponse<ModelPrediction>>("/api/ai/stress-predictions", {
        featureVersion: features.featureVersion, features: features.features,
      });
      const prediction = response.data;
      await httpClient.post("/api/v1/health-metrics/stress-predictions", {
        featureDate: features.featureDate, featureVersion: features.featureVersion, timezone: features.timezone,
        stressScore: prediction.stressScore, relativeLevel: prediction.relativeLevel,
        confidence: prediction.confidence, modelVersion: prediction.modelVersion,
      });
      created++;
    }
    return { created, withoutData, withoutDataDates };
  },
};
