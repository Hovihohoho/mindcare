import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@/app/styles/globals.css";
import { Button } from "@/shared";
import { healthDateKey } from "@/features/health/lib/healthMetrics";
import { ProgressMetricsChart } from "./ProgressMetricsChart";
import type { DailyMetrics } from "./DailyMetricsTable";

// Synthetic data for isolated visual checks, never imported by the application.
const end = Date.parse(`${healthDateKey(new Date())}T12:00:00+07:00`);
const rows: [string, DailyMetrics][] = Array.from({ length: 28 }, (_, index) => {
  const date = healthDateKey(new Date(end - (27 - index) * 86_400_000));
  return [date, {
    emotion: { averageScore: Math.sin(index / 3), count: 2 },
    steps: 5200 + Math.round(Math.sin(index / 2) * 2500),
    sleep: 7 + Math.cos(index / 2) * 0.8,
    exercise: index % 7 === 0 ? 0 : 20 + index % 5 * 10,
    ...(index === 12 || index === 13 ? {} : { stress: { id: date, featureDate: date, stressScore: 2 + index % 3, relativeLevel: "NORMAL", confidence: 0.8, modelVersion: "preview", alertLevel: "INFORMATIONAL" } }),
  }];
});

export function ProgressChartPreview() {
  const [state, setState] = useState("default");
  return <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
    <label className="flex flex-wrap items-center gap-3 text-sm">Dữ liệu minh họa · trạng thái
      <select value={state} onChange={(event) => setState(event.target.value)} className="focus-ring rounded-lg border border-line px-3">
        {["default", "hover", "focus", "active", "disabled", "loading", "error", "success", "empty"].map((value) => <option key={value}>{value}</option>)}
      </select>
    </label>
    <p className="text-xs text-muted">Hover, focus và active: tương tác với checkbox, biểu đồ và nút cập nhật.</p>
    <ProgressMetricsChart rows={state === "empty" ? [] : rows}
      actions={<Button variant="outline" disabled={state === "disabled"} loading={state === "loading"}>Cập nhật dự đoán AI</Button>}
      status={state === "error" ? <p className="text-rose-700" role="alert">Chưa tải được dự đoán AI. Các chỉ số khác vẫn hiển thị bình thường.</p> : state === "success" ? <p role="status">Đã cập nhật dự đoán AI.</p> : undefined} />
  </main>;
}

createRoot(document.getElementById("root")!).render(<ProgressChartPreview />);
