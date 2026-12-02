import { useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@/app/styles/globals.css";
import { DailyMetricsTable, type DailyMetrics } from "./DailyMetricsTable";

// Isolated visual fixture; never imported by the application.
const rows: [string, DailyMetrics][] = Array.from({ length: 28 }, (_, index) => [
  `2026-11-${String(28 - index).padStart(2, "0")}`,
  { emotion: { averageScore: (index % 5 - 2) / 2, count: 2 }, steps: 5200 + index * 125, sleep: 6.8,
    ...(index === 0 ? {} : { stress: { id: String(index), featureDate: `2026-11-${String(28 - index).padStart(2, "0")}`, stressScore: 2, relativeLevel: "NORMAL" as const, confidence: 0.8, modelVersion: "preview", alertLevel: "INFORMATIONAL" } }) },
]);

export function Preview() {
  const [state, setState] = useState("default");
  return <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
    <label className="flex flex-wrap items-center gap-3 text-sm">Dữ liệu minh họa · trạng thái
      <select value={state} onChange={(event) => setState(event.target.value)} className="focus-ring rounded-lg border border-line px-3">
        {["default", "hover", "focus", "active", "disabled", "loading", "error", "success", "empty", "insufficient"].map((value) => <option key={value}>{value}</option>)}
      </select>
    </label>
    <p className="text-xs text-muted">Hover, focus và active: tương tác với nút phân trang. Disabled: nút Trang trước ở trang đầu.</p>
    <DailyMetricsTable rows={state === "empty" ? [] : rows} selectedDate={null} insufficientDataDates={new Set(state === "insufficient" ? [rows[0][0]] : [])} generating={state === "loading"} loadingPredictions={false} predictionError={state === "error"} />
  </main>;
}

createRoot(document.getElementById("root")!).render(<MemoryRouter><Preview /></MemoryRouter>);
