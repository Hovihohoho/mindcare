import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const metrics = await server.ssrLoadModule("/src/features/health/lib/healthMetrics.ts");
  const point = (value, unit = "h", count = 1) => ({
    value, unit, count, periodStart: "2026-11-15T17:00:00Z", periodEnd: "2026-11-16T17:00:00Z",
    minimumValue: value, maximumValue: value, aggregation: "SUM",
  });
  const sleep = [6.6, 7.2, 7.9, 6.9, 6.3, 7.1, 6.8].map((value) => point(value));
  const exercise = [0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7].map((value) => point(value));
  assert.ok(Math.abs(metrics.healthMetricValue("SLEEP_SESSION", sleep) - 48.8) < 1e-9);
  assert.ok(Math.abs(metrics.healthMetricValue("EXERCISE_SESSION", exercise) - 294) < 1e-9);
  assert.equal(metrics.healthDisplayValue("SLEEP_SESSION", 408, "min"), 6.8);
  assert.equal(metrics.healthDisplayValue("EXERCISE_SESSION", 120, "s"), 2);
  assert.equal(metrics.healthMetricValue("SLEEP_SESSION", []), null);
  assert.equal(metrics.healthMetricValue("STEP_COUNT", [point(0, "count")]), 0);
  assert.equal(metrics.healthMetricValue("SLEEP_SESSION", [point(0, "h", 0)]), null);
  assert.equal(metrics.healthMetricValue("HEART_RATE", [point(60, "bpm", 1), point(80, "bpm", 3)]), 75);

  const now = new Date("2026-11-15T18:00:00Z");
  const current = metrics.healthDateRange(7, 0, now);
  const previous = metrics.healthDateRange(7, 7, now);
  assert.deepEqual(current, { from: "2026-11-09T17:00:00.000Z", to: "2026-11-16T17:00:00.000Z" });
  assert.equal(previous.to, current.from);
  assert.equal(metrics.healthDateKey(now), "2026-11-16");

  const { stressPredictionApi } = await server.ssrLoadModule("/src/features/progress/api/stressPrediction.api.ts");
  const { httpClient } = await server.ssrLoadModule("/src/shared/api/httpClient.ts");
  const today = metrics.healthDateKey(new Date());
  const yesterday = metrics.healthDateKey(new Date(Date.parse(metrics.healthDateRange(1).from) - 86_400_000));
  const stored = [];
  let predictionsMade = 0;
  let featureRequests = 0;
  httpClient.defaults.adapter = async (config) => {
    let data;
    if (config.method === "get" && config.url.endsWith("stress-predictions")) {
      data = [...stored];
    } else if (config.url.endsWith("stress-features")) {
      featureRequests++;
      const available = [today, yesterday].includes(config.params.date);
      data = { featureDate: config.params.date, featureVersion: "pmdata-features-v2", timezone: metrics.healthTimezone,
        features: [available ? 72 : null, ...Array(24).fill(null)], availableBaseFeatureCount: available ? 1 : 0 };
    } else if (config.url === "/api/ai/stress-predictions") {
      assert.equal(JSON.parse(config.data).features.length, 25);
      assert.equal(JSON.parse(config.data).features[0], 72);
      predictionsMade++;
      data = { data: { stressScore: 3, confidence: 0.8, relativeLevel: "NORMAL", modelVersion: "test-model" } };
    } else if (config.method === "post" && config.url.endsWith("stress-predictions")) {
      data = { ...JSON.parse(config.data), id: String(stored.length), alertLevel: "INFORMATIONAL" };
      stored.push(data);
    } else throw new Error(`Unexpected request: ${config.method} ${config.url}`);
    return { data, status: 200, statusText: "OK", headers: {}, config };
  };
  const generated = await stressPredictionApi.generateMissing();
  assert.equal(generated.created, 2);
  assert.equal(generated.withoutData, 26);
  assert.equal(generated.withoutDataDates.length, 26);
  assert.equal(featureRequests, 28);
  assert.equal(predictionsMade, 2);
  assert.equal(stored[0].featureDate, today);
  assert.equal(stored[0].stressScore, 3);
  const regenerated = await stressPredictionApi.generateMissing();
  assert.equal(regenerated.created, 0);
  assert.equal(regenerated.withoutData, 26);
  assert.equal(regenerated.withoutDataDates.length, 26);
  assert.equal(predictionsMade, 2, "Existing predictions must not be recreated");
  httpClient.defaults.adapter = async () => { throw Object.assign(new Error("History unavailable"), { response: { status: 400 } }); };
  await assert.rejects(stressPredictionApi.history(), /History unavailable/);
  await assert.rejects(stressPredictionApi.generateMissing(), /History unavailable/);

  const { ProgressPage } = await server.ssrLoadModule("/src/features/progress/pages/ProgressPage.tsx");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(["weekly-progress"], {
    currentEmotion: [], previousEmotion: [], dailyEmotion: [],
    currentHealth: { STEP_COUNT: [point(43825, "count")], SLEEP_SESSION: sleep, EXERCISE_SESSION: exercise },
    previousHealth: {}, dailyHealth: { SLEEP_SESSION: [point(6.8)] }, carePlans: [], latestAssessment: null,
  });
  client.setQueryData(["stress-predictions"], []);
  const render = () => renderToStaticMarkup(React.createElement(QueryClientProvider, { client },
    React.createElement(MemoryRouter, null, React.createElement(ProgressPage))));
  let html = render();
  assert.ok(html.includes("48,8 giờ"));
  assert.ok(html.includes("294 phút"));
  assert.ok(html.includes("6,8 giờ"));
  assert.ok(html.includes("Chưa có dự đoán"));
  assert.ok(html.includes("Cập nhật dự đoán AI"));
  client.setQueryData(["stress-predictions"], [{ ...stored[0], featureDate: "2026-11-16" }]);
  html = render();
  assert.ok(html.includes("3/5"));
  client.clear();
  console.log("PASS: health units, Vietnam date ranges, prediction generation/storage/retries, and Progress rendering.");
} finally {
  await server.close();
}
