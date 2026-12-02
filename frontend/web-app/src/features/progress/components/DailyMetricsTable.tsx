/* Hallmark · component scope · existing MindCare tokens · pre-emit critique: P4 H5 E4 S5 R5 V4 */
import { BrainCircuit, ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Card } from "@/shared";
import { emotionOptionFromScore } from "@/features/emotion/utils/emotion-calendar.utils";
import type { StressPrediction } from "../api/stressPrediction.api";

export type DailyMetrics = {
  emotion?: { averageScore: number | null; count: number };
  steps?: number;
  sleep?: number;
  exercise?: number;
  stress?: StressPrediction;
};

interface DailyMetricsTableProps {
  rows: [string, DailyMetrics][];
  selectedDate: string | null;
  insufficientDataDates: Set<string>;
  generating: boolean;
  loadingPredictions: boolean;
  predictionError: boolean;
}

const format = (value: number, digits = 0) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(value);
const stressLabels: Record<number, string> = {
  1: "Căng thẳng rất thấp",
  2: "Căng thẳng thấp",
  3: "Căng thẳng trung bình",
  4: "Căng thẳng cao",
  5: "Căng thẳng rất cao",
};

export function DailyMetricsTable({ rows, selectedDate, insufficientDataDates, generating, loadingPredictions, predictionError }: DailyMetricsTableProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSize = Number(searchParams.get("metricsSize"));
  const pageSize = [7, 14, 28].includes(requestedSize) ? requestedSize : 7;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const selectedIndex = rows.findIndex(([date]) => date === selectedDate);
  const requestedPage = Number(searchParams.get("metricsPage"));
  const initialPage = selectedIndex >= 0 ? Math.floor(selectedIndex / pageSize) + 1 : 1;
  const page = Math.min(pageCount, Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : initialPage);
  const start = (page - 1) * pageSize;
  const visibleRows = rows.slice(start, start + pageSize);

  function changePage(nextPage: number) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("metricsPage", String(nextPage));
      return next;
    }, { replace: true, preventScrollReset: true });
  }

  return <Card className="min-w-0 overflow-hidden">
    <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-brand-700">LỊCH SỬ THEO NGÀY</p>
        <h2 id="daily-metrics-title" className="mt-2 text-xl font-bold text-slate-900">Chỉ số của bạn</h2>
        <p className="mt-2 text-sm text-muted">Cảm xúc, vận động và giấc ngủ trong 28 ngày gần nhất.</p>
      </div>
      <span className="shrink-0 self-start rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 sm:self-center">{format(rows.length)} ngày có dữ liệu</span>
    </div>

    {rows.length ? <>
      <p id="daily-metrics-scroll-hint" className="px-5 pt-4 text-xs text-muted md:hidden">Vuốt ngang để xem đầy đủ các chỉ số và dự đoán AI.</p>
      <div className="focus-ring overflow-x-auto" role="region" aria-labelledby="daily-metrics-title" tabIndex={0}>
        <table className="w-full min-w-[760px] text-left text-sm" aria-labelledby="daily-metrics-title">
          <thead className="border-b border-line bg-slate-50 text-xs text-slate-600">
            <tr>
              <th scope="col" className="px-6 py-4 font-semibold">Ngày ghi nhận</th>
              <th scope="col" className="px-5 py-4 font-semibold">Cảm xúc</th>
              <th scope="col" className="px-5 py-4 text-right font-semibold">Bước chân</th>
              <th scope="col" className="px-5 py-4 text-right font-semibold">Giấc ngủ</th>
              <th scope="col" className="min-w-60 bg-brand-50/60 px-6 py-4 font-semibold text-brand-700"><span className="inline-flex items-center gap-2"><BrainCircuit aria-hidden="true" className="size-4" />Dự đoán của AI</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visibleRows.map(([date, item]) => {
              const day = new Date(`${date}T12:00:00`);
              const emotion = item.emotion?.count ? emotionOptionFromScore(item.emotion.averageScore) : undefined;
              return <tr key={date} aria-selected={selectedDate === date || undefined} className={selectedDate === date ? "bg-brand-50" : "hover:bg-slate-50/70"}>
                <th scope="row" className="px-6 py-4 font-normal">
                  <time dateTime={date} className="block whitespace-nowrap font-semibold text-slate-900">{day.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}</time>
                  <span className="mt-1 block text-xs capitalize text-muted">{day.toLocaleDateString("vi-VN", { weekday: "long" })}{selectedDate === date && " · Đang chọn"}</span>
                </th>
                <td className="px-5 py-4">
                  <span className="font-semibold text-slate-900">{emotion?.label ?? <span className="font-normal text-muted">—</span>}</span>
                  {!!item.emotion?.count && <span className="mt-1 block text-xs text-muted">{format(item.emotion.count)} lần check-in</span>}
                </td>
                <td className="px-5 py-4 text-right font-medium tabular-nums text-slate-900">{item.steps === undefined ? <span className="text-muted">—</span> : format(item.steps)}</td>
                <td className="whitespace-nowrap px-5 py-4 text-right font-medium tabular-nums text-slate-900">{item.sleep === undefined ? <span className="text-muted">—</span> : `${format(item.sleep, 1)} giờ`}</td>
                <td className="bg-brand-50/30 px-6 py-4">
                  {item.stress ? <>
                    <span className="inline-block rounded-md bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-900">{stressLabels[item.stress.stressScore] ?? "Chưa xác định mức căng thẳng"}</span>
                    <span className="mt-1.5 block text-xs text-muted">Ước lượng từ AI</span>
                  </> : <span className={predictionError ? "text-xs text-rose-700" : "text-xs text-muted"}>
                    {insufficientDataDates.has(date) ? "Không đủ chỉ số" : generating ? "Đang dự đoán…" : loadingPredictions ? "Đang tải…" : predictionError ? "Lỗi tải dữ liệu" : "Chưa có dự đoán"}
                  </span>}
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-4 border-t border-line px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <p className="text-xs text-muted" role="status">Hiển thị <span className="font-semibold text-slate-700">{start + 1}–{Math.min(start + pageSize, rows.length)}</span> trong {rows.length} ngày</p>
          <label className="flex items-center gap-2 whitespace-nowrap text-xs text-muted">
            Số dòng mỗi trang
            <select className="focus-ring h-11 rounded-lg border border-line bg-white px-2 text-sm font-medium text-slate-700 hover:border-brand-500" value={pageSize} onChange={(event) => {
              const size = event.target.value;
              setSearchParams((previous) => {
                const next = new URLSearchParams(previous);
                next.set("metricsSize", size);
                next.set("metricsPage", "1");
                return next;
              }, { replace: true, preventScrollReset: true });
            }}>
              {[7, 14, 28].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        </div>
        <nav aria-label="Phân trang chỉ số" className="flex flex-wrap items-center gap-1">
          <Button variant="ghost" className="size-11 shrink-0 rounded-lg px-0 active:bg-slate-200" aria-label="Trang trước" disabled={page === 1} onClick={() => changePage(page - 1)}><ChevronLeft aria-hidden="true" className="size-4" /></Button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => <Button key={number} variant={page === number ? "primary" : "ghost"} className="size-11 shrink-0 rounded-lg px-0 active:opacity-80" aria-label={`Trang ${number}`} aria-current={page === number ? "page" : undefined} onClick={() => changePage(number)}>{number}</Button>)}
          <Button variant="ghost" className="size-11 shrink-0 rounded-lg px-0 active:bg-slate-200" aria-label="Trang sau" disabled={page === pageCount} onClick={() => changePage(page + 1)}><ChevronRight aria-hidden="true" className="size-4" /></Button>
        </nav>
      </div>
      <p className="border-t border-line px-5 py-3 text-xs leading-5 text-muted sm:px-6">Dấu — là ngày chưa có chỉ số. Dự đoán AI hỗ trợ tự theo dõi, không phải chẩn đoán y khoa.</p>
    </> : <div className="flex flex-col items-center px-5 py-12 text-center">
      <ClipboardList aria-hidden="true" className="size-8 text-brand-600" />
      <h3 className="mt-4 font-semibold text-slate-900">Chưa có chỉ số theo ngày</h3>
      <p className="mt-2 text-sm text-muted">Ghi nhận cảm xúc hoặc đồng bộ sức khỏe để bắt đầu theo dõi.</p>
      <Link to="/emotion" className="focus-ring mt-5 inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-brand-700 hover:bg-brand-50">Check-in cảm xúc</Link>
    </div>}
  </Card>;
}
