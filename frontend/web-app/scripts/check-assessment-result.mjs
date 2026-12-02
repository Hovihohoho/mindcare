import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { resultSummary, assessmentReviewQuestion } = await server.ssrLoadModule("/src/features/assessment/utils/resultSummary.ts");
  const base = { resultId: "example-result", assessmentCode: "WHO-5", assessmentVersion: 1, totalScore: 22,
    normalizedScore: 88, interpretationLevel: "ADEQUATE_WELL_BEING", riskLevel: "ADEQUATE_WELL_BEING",
    riskSignals: [], recommendations: [], screeningNotice: "Kết quả không phải chẩn đoán.", createdAt: "2026-12-02T00:00:00Z" };
  assert.equal(resultSummary(base).score, 88);
  assert.equal(resultSummary({ ...base, normalizedScore: null }).score, 88);
  assert.ok(resultSummary(base).title.includes("tích cực"));
  assert.ok(!resultSummary(base).title.includes("well-being"));
  assert.ok(resultSummary({ ...base, totalScore: 8, normalizedScore: 32, interpretationLevel: "LOW_WELL_BEING" }).title.includes("quan tâm"));
  const pss = { ...base, assessmentCode: "PSS-10", totalScore: 38, normalizedScore: null, interpretationLevel: "TRACKING_ONLY" };
  assert.equal(resultSummary(pss).maximum, 40);
  assert.ok(resultSummary(pss).scoreMeaning.includes("không chia ngưỡng"));
  for (const [code, maximum] of [["PHQ-9", 27], ["GAD-7", 21]]) {
    const value = { ...base, assessmentCode: code, totalScore: 20, normalizedScore: null, interpretationLevel: "SEVERE" };
    assert.equal(resultSummary(value).maximum, maximum);
    assert.ok(resultSummary(value).nextSteps.some((step) => step.includes("Sớm liên hệ")));
  }
  const safety = { ...base, assessmentCode: "PHQ-9", totalScore: 1, normalizedScore: null,
    interpretationLevel: "MINIMAL", riskSignals: [{ type: "SELF_HARM_ITEM", reasonCode: "PHQ9_ITEM_9", responseValue: 1, ruleVersion: "v1" }] };
  assert.ok(resultSummary(safety).hasSafetySignal);
  assert.ok(!resultSummary(safety).title.includes("ít dấu hiệu"));
  const prompt = assessmentReviewQuestion(base);
  assert.ok(prompt.includes("WHO-5") && prompt.includes("88/100") && prompt.includes("Điểm gốc: 22"));
  assert.ok(prompt.length <= 4000);

  const { AssessmentResultPage } = await server.ssrLoadModule("/src/features/assessment/pages/AssessmentResultPage.tsx");
  const render = (result) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(["assessment-result", result.resultId], result);
    client.setQueryData(["risk-alert", result.resultId], null);
    client.setQueryData(["assessment-evidence", result.assessmentCode], { evidence: null });
    client.setQueryData(["ai-chat-consent"], { accepted: true });
    const html = renderToStaticMarkup(React.createElement(QueryClientProvider, { client },
      React.createElement(MemoryRouter, { initialEntries: [`/assessments/${result.assessmentCode}/result?resultId=${result.resultId}`] },
        React.createElement(AssessmentResultPage))));
    client.clear();
    return html;
  };
  const html = render(base);
  assert.ok(html.includes("Bạn đang có cảm nhận tích cực"));
  assert.ok(html.includes("<details") && !html.includes("well-being"));
  assert.ok(html.indexOf("Bạn đang có") < html.indexOf("Điểm của bạn"));
  assert.ok(html.includes("Giải thích kết quả với AI"));
  const safetyHtml = render(safety);
  assert.ok(safetyHtml.includes("Ưu tiên thông tin an toàn"));
  assert.ok(!safetyHtml.includes("Giải thích kết quả với AI"));

  const { askAssessmentReview } = await server.ssrLoadModule("/src/features/ai-chat/api/chat.api.ts");
  const { httpClient } = await server.ssrLoadModule("/src/shared/api/httpClient.ts");
  httpClient.defaults.adapter = async (config) => {
    const payload = JSON.parse(config.data);
    assert.equal(config.url, "/api/ai/chat");
    assert.deepEqual(payload.assessmentContext, { code: "WHO-5", totalScore: 22, normalizedScore: 88, interpretationLevel: "ADEQUATE_WELL_BEING" });
    assert.equal(payload.question, prompt);
    assert.ok(payload.requestId);
    return { data: { data: { answer: "Example", sources: [] } }, status: 200, statusText: "OK", headers: {}, config };
  };
  await askAssessmentReview(prompt, { code: "WHO-5", totalScore: 22, normalizedScore: 88, interpretationLevel: "ADEQUATE_WELL_BEING" });
  console.log("PASS: assessment-specific explanations, score direction, safety precedence, result layout, and contextual AI request.");
} finally {
  await server.close();
}
