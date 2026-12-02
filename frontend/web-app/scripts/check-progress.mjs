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
  assert.ok(html.includes("Căng thẳng trung bình"));
  assert.ok(html.includes("Biểu đồ chỉ số tổng hợp"));
  assert.ok(!html.includes("Điểm trung bình tuần"));
  assert.ok(!html.includes("Dự đoán AI theo ngày"));

  const chart = await server.ssrLoadModule("/src/features/progress/lib/progressChart.ts");
  const chartRows = [
    ["2026-12-02", { steps: 12000, sleep: 6.8, exercise: 42, emotion: { count: 2, averageScore: -1 }, stress: { stressScore: 3 } }],
    ["2026-11-30", { steps: 0, sleep: 0, exercise: 0, emotion: { count: 1, averageScore: 0 } }],
    ["2026-11-29", { steps: NaN, emotion: { count: 0, averageScore: 2 } }],
  ];
  const series = chart.buildProgressChart(chartRows, 7, "2026-12-02");
  assert.deepEqual(series.dates, ["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
  const stepsSeries = series.series.find((item) => item.key === "steps");
  assert.deepEqual(stepsSeries.values, [null, null, null, null, 0, null, 12000]);
  assert.equal(stepsSeries.max, 12000);
  assert.deepEqual(chart.lineSegments([1, 2, null, 0, null, 3], (i) => i, (value) => value), ["0,1 1,2", "3,0", "5,3"]);
  assert.equal(chart.buildProgressChart([], 28, "2026-12-02").dates.length, 28);
  assert.ok(chart.buildProgressChart([], 28, "2026-12-02").series.every((item) => item.max > item.min && item.count === 0));
  assert.equal(series.series.find((item) => item.key === "emotion").values[3], null);
  assert.equal(series.series.find((item) => item.key === "exercise").values[6], 42);
  assert.equal(chart.metricDisplay("sleep", 6.8), "6,8 giờ");
  assert.equal(chart.metricDisplay("emotion", 0), "Bình thường");
  assert.equal(chart.metricDisplay("stress", 3), "Căng thẳng trung bình");
  const { ProgressMetricsChart } = await server.ssrLoadModule("/src/features/progress/components/ProgressMetricsChart.tsx");
  const chartHtml = renderToStaticMarkup(React.createElement(ProgressMetricsChart, {
    rows: [[metrics.healthDateKey(new Date()), chartRows[0][1]]],
  }));
  assert.equal((chartHtml.match(/type="checkbox"/g) ?? []).length, 5);
  assert.equal((chartHtml.match(/data-metric=/g) ?? []).length, 2);
  assert.equal((chartHtml.match(/checked=""/g) ?? []).length, 2);
  assert.equal((chartHtml.match(/disabled=""/g) ?? []).length, 3);
  assert.ok(!chartHtml.includes('role="tooltip"'));
  assert.ok(!chartHtml.includes('type="range"'));
  assert.ok([...chartHtml.matchAll(/<polyline[^>]+>/g)].every(([line]) => !line.includes("stroke-dasharray") && line.includes('stroke-width="2.5"')));

  const { DailyMetricsTable } = await server.ssrLoadModule("/src/features/progress/components/DailyMetricsTable.tsx");
  const rows = Array.from({ length: 28 }, (_, index) => [
    `2026-11-${String(28 - index).padStart(2, "0")}`,
    { emotion: { averageScore: index === 0 ? null : 0, count: 2 }, steps: 0, sleep: 6.8,
      ...(index === 0 ? { stress: stored[0] } : {}) },
  ]);
  const tableProps = { rows, selectedDate: null, insufficientDataDates: new Set(), generating: false, loadingPredictions: false, predictionError: false };
  const renderTable = (url = "/progress", overrides = {}) => renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: [url] }, React.createElement(DailyMetricsTable, { ...tableProps, ...overrides })));
  const dates = (markup) => [...markup.matchAll(/dateTime="([^"]+)"/g)].map((match) => match[1]);
  html = renderTable();
  assert.equal((html.match(/scope="col"/g) ?? []).length, 5);
  assert.ok(html.includes("Dự đoán của AI"));
  assert.deepEqual(dates(html), rows.slice(0, 7).map(([date]) => date));
  assert.match(html, /disabled="" aria-label="Trang trước"/);
  assert.ok(!html.includes("NaN"));
  assert.deepEqual(dates(renderTable("/progress?metricsPage=2")), rows.slice(7, 14).map(([date]) => date));
  html = renderTable("/progress?metricsPage=999");
  assert.deepEqual(dates(html), rows.slice(21).map(([date]) => date));
  assert.match(html, /disabled="" aria-label="Trang sau"/);
  assert.deepEqual(dates(renderTable("/progress?metricsPage=invalid&metricsSize=invalid")), rows.slice(0, 7).map(([date]) => date));
  assert.equal(dates(renderTable("/progress?metricsSize=14")).length, 14);
  assert.equal(dates(renderTable("/progress?metricsSize=28")).length, 28);
  html = renderTable("/progress?date=2026-11-05", { selectedDate: "2026-11-05" });
  assert.ok(dates(html).includes("2026-11-05"));
  assert.ok(html.includes("Đang chọn"));
  assert.ok(renderTable("/progress", { generating: true }).includes("Đang dự đoán…"));
  assert.ok(renderTable("/progress", { loadingPredictions: true }).includes("Đang tải…"));
  assert.ok(renderTable("/progress", { predictionError: true }).includes("Lỗi tải dữ liệu"));
  assert.ok(renderTable("/progress", { insufficientDataDates: new Set([rows[1][0]]) }).includes("Không đủ chỉ số"));
  html = renderTable("/progress", { rows: [] });
  assert.ok(html.includes("Chưa có chỉ số theo ngày"));
  assert.ok(!html.includes("Phân trang chỉ số"));
  client.clear();
  console.log("PASS: health units, Vietnam date ranges, prediction generation/storage/retries, Progress rendering, table pagination, date links, prediction states, and combined chart data/gaps/solid lines.");
} finally {
  await server.close();
}
