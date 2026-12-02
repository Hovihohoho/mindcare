/* Hallmark · component scope · MindCare tokens · pre-emit critique: P4 H5 E4 S5 R5 V4 */
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { Button, Card } from "@/shared";
import type { DailyMetrics } from "./DailyMetricsTable";
import { buildProgressChart, chartDate, chartNumber, lineSegments, metricDisplay, type ProgressMetricKey } from "../lib/progressChart";

interface ProgressMetricsChartProps {
  rows: [string, DailyMetrics][];
  selectedDate?: string | null;
  actions?: ReactNode;
  status?: ReactNode;
}

export function ProgressMetricsChart({ rows, selectedDate, actions, status }: ProgressMetricsChartProps) {
  const id = useId();
  const [selected, setSelected] = useState<ProgressMetricKey[]>(["emotion", "stress"]);
  const [days, setDays] = useState(28);
  const [activeDate, setActiveDate] = useState<string | null>(selectedDate ?? null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const plot = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!tooltipOpen) return;
    const dismissOutside = (event: globalThis.PointerEvent) => {
      if (!plot.current?.contains(event.target as Node)) setTooltipOpen(false);
    };
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [tooltipOpen]);

  const { dates, series } = buildProgressChart(rows, days);
  const visible = series.filter((metric) => selected.includes(metric.key));
  const requestedIndex = activeDate ? dates.indexOf(activeDate) : -1;
  const lastObserved = dates.map((_, index) => visible.some((metric) => metric.values[index] !== null)).lastIndexOf(true);
  const active = requestedIndex >= 0 ? requestedIndex : Math.max(0, lastObserved >= 0 ? lastObserved : dates.length - 1);
  const hasData = visible.some((metric) => metric.count > 0);
  const left = 52;
  const right = 18;
  const top = 24;
  const bottom = 264;
  const x = (index: number) => left + index * (width - left - right) / (dates.length - 1);
  const y = (value: number, min: number, max: number) => bottom - (value - min) / (max - min) * (bottom - top);
  const tickCount = width < 480 ? 3 : 6;
  const ticks = Array.from({ length: tickCount }, (_, index) => Math.round(index * (dates.length - 1) / (tickCount - 1)));
  const single = visible.length === 1 ? visible[0] : null;
  const tooltipWidth = Math.min(236, width - 16);
  const tooltipLeft = Math.max(8, Math.min(width - tooltipWidth - 8,
    x(active) + tooltipWidth + 12 <= width ? x(active) + 12 : x(active) - tooltipWidth - 12));

  function selectDayAtPointer(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - bounds.left) * width / bounds.width;
    const index = Math.round((position - left) / (width - left - right) * (dates.length - 1));
    setActiveDate(dates[Math.max(0, Math.min(dates.length - 1, index))]);
    setTooltipOpen(true);
  }

  return <Card className="min-w-0 p-5 sm:p-6">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-brand-700">Xu hướng theo ngày</p>
        <h2 id={`${id}-title`} className="mt-1 text-xl font-bold">Biểu đồ chỉ số tổng hợp</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Chọn tối đa 2 chỉ số để theo dõi và so sánh.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted">Thời gian
          <select className="focus-ring h-11 rounded-lg border border-line bg-white px-3 text-slate-700" value={days} onChange={(event) => { setDays(Number(event.target.value)); setTooltipOpen(false); }}>
            {[7, 14, 28].map((value) => <option key={value} value={value}>{value} ngày</option>)}
          </select>
        </label>
        {actions}
      </div>
    </div>

    <fieldset className="mt-6 border-0 p-0">
      <legend className="sr-only">Chọn chỉ số hiển thị trên biểu đồ</legend>
      <div className="flex flex-wrap items-center gap-2">
        {series.map((metric) => <label key={metric.key} className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm ${selected.includes(metric.key) ? "cursor-pointer border-line bg-slate-50" : selected.length >= 2 ? "cursor-not-allowed border-transparent text-muted opacity-50" : "cursor-pointer border-transparent text-muted hover:bg-slate-50"}`}>
          <input type="checkbox" className="focus-ring size-4 min-h-0 cursor-pointer accent-brand-700 disabled:cursor-not-allowed" checked={selected.includes(metric.key)} disabled={!selected.includes(metric.key) && selected.length >= 2} aria-describedby={`${id}-selection-hint`} onChange={(event) => {
            const checked = event.target.checked;
            setSelected((previous) => checked ? previous.length < 2 ? [...previous, metric.key] : previous : previous.filter((key) => key !== metric.key));
            setTooltipOpen(false);
          }} />
          <svg aria-hidden="true" width="22" height="8" className={metric.color}><line x1="0" x2="22" y1="4" y2="4" stroke="currentColor" strokeWidth="2.5" /></svg>
          <span>{metric.label}</span>
        </label>)}
        <Button variant="ghost" className="rounded-lg px-3 text-xs" disabled={!selected.length} onClick={() => { setSelected([]); setTooltipOpen(false); }}>Bỏ chọn</Button>
      </div>
      <p id={`${id}-selection-hint`} className="mt-2 text-xs text-muted">Đã chọn {selected.length}/2 chỉ số. Bỏ chọn một chỉ số để chọn chỉ số khác.</p>
    </fieldset>

    <div ref={container} className="mt-6 min-w-0">
      {!selected.length || !hasData ? <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl bg-slate-50 px-5 text-center">
        <ChartNoAxesCombined aria-hidden="true" className="size-8 text-brand-600" />
        <p className="text-sm font-semibold">{selected.length ? "Chưa có dữ liệu cho các chỉ số đang chọn" : "Chọn ít nhất một chỉ số để xem biểu đồ"}</p>
        <p className="text-xs leading-5 text-muted">{selected.length ? "Thử chọn chỉ số khác hoặc mở rộng khoảng thời gian." : "Bạn có thể chọn một hoặc hai chỉ số ở trên."}</p>
      </div> : <>
        <p className="text-xs font-medium text-muted">{single ? `${single.label} (${single.unit})` : "Thang so sánh tương đối · 0–100"}</p>
        <p id={`${id}-instructions`} className="mt-1 text-xs leading-5 text-muted">Rê chuột hoặc chạm vào ngày để xem chi tiết.<span className="sr-only"> Dùng phím mũi tên trái, phải để chuyển ngày; nhấn Escape để đóng thông tin.</span></p>
        <div ref={plot} className="focus-ring relative mt-2 rounded-lg" tabIndex={0} role="group" aria-label="Khám phá biểu đồ theo ngày" aria-describedby={`${id}-instructions${tooltipOpen ? ` ${id}-tooltip` : ""}`} onFocus={() => setTooltipOpen(true)} onBlur={() => setTooltipOpen(false)} onPointerLeave={(event) => { if (event.pointerType !== "touch") setTooltipOpen(false); }} onKeyDown={(event) => {
          if (event.key === "Escape") { setTooltipOpen(false); return; }
          let index = active;
          if (event.key === "ArrowLeft") index = Math.max(0, active - 1);
          else if (event.key === "ArrowRight") index = Math.min(dates.length - 1, active + 1);
          else if (event.key === "Home") index = 0;
          else if (event.key === "End") index = dates.length - 1;
          else return;
          event.preventDefault();
          setActiveDate(dates[index]);
          setTooltipOpen(true);
        }}>
          <svg role="img" aria-labelledby={`${id}-title ${id}-description`} className="block w-full touch-pan-y" viewBox={`0 0 ${width} 300`} height="300" onPointerMove={selectDayAtPointer} onPointerDown={selectDayAtPointer}>
            <desc id={`${id}-description`}>{visible.map((metric) => metric.label).join(", ")}. Dữ liệu từ {chartDate(dates[0])} đến {chartDate(dates.at(-1)!)}. Ngày thiếu dữ liệu được ngắt đường.</desc>
            {[0, 25, 50, 75, 100].map((tick) => {
              const position = y(tick, 0, 100);
              return <g key={tick}>
                <line x1={left} x2={width - right} y1={position} y2={position} className="text-line" stroke="currentColor" strokeDasharray={tick === 0 ? undefined : "3 4"} />
                <text x={left - 10} y={position + 4} textAnchor="end" className="fill-current text-[11px] text-muted">{chartNumber(single ? single.min + tick / 100 * (single.max - single.min) : tick)}</text>
              </g>;
            })}
            {ticks.map((index) => <text key={index} x={x(index)} y={289} textAnchor="middle" className="fill-current text-[11px] text-muted">{chartDate(dates[index])}</text>)}
            {tooltipOpen && <line x1={x(active)} x2={x(active)} y1={top} y2={bottom} className="text-slate-400" stroke="currentColor" strokeDasharray="4 4" />}
            {visible.map((metric) => <g key={metric.key} className={metric.color} data-metric={metric.key}>
              {lineSegments(metric.values, x, (value) => y(value, metric.min, metric.max)).map((points, index) => <polyline key={index} points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />)}
              {metric.values.map((value, index) => value === null ? null : <circle key={dates[index]} cx={x(index)} cy={y(value, metric.min, metric.max)} r={tooltipOpen && index === active ? 4.5 : 2.5} fill="currentColor" stroke="var(--color-white)" strokeWidth={tooltipOpen && index === active ? 1.5 : 0} />)}
            </g>)}
          </svg>
          {tooltipOpen && <div id={`${id}-tooltip`} role="tooltip" aria-live="polite" className="pointer-events-none absolute top-3 z-10 rounded-xl border border-line bg-white p-3 shadow-lg" style={{ left: tooltipLeft, width: tooltipWidth }}>
            <p className="border-b border-line pb-2 text-sm font-semibold text-slate-900"><time dateTime={dates[active]}>Ngày {chartDate(dates[active])}</time></p>
            <div className="mt-2 space-y-3">
              {visible.map((metric) => <div key={metric.key}>
                <p className={`text-xs font-semibold ${metric.color}`}>{metric.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{metricDisplay(metric.key, metric.values[active])}</p>
                <p className="mt-0.5 text-xs text-muted">Thang {chartNumber(metric.min)}–{chartNumber(metric.max)} {metric.unit}</p>
              </div>)}
            </div>
          </div>}
        </div>
      </>}
    </div>
    <p className="mt-5 text-xs leading-5 text-muted">{visible.length > 1 ? "Mỗi đường dùng thang riêng để so sánh xu hướng, không phải phần trăm mục tiêu hay điểm sức khỏe. " : ""}Ngày thiếu dữ liệu được ngắt đường, không tính là 0. Chọn một chỉ số để xem trục dọc theo đơn vị gốc.</p>
    {status && <div className="mt-4 border-t border-line pt-4 text-sm">{status}</div>}
  </Card>;
}
