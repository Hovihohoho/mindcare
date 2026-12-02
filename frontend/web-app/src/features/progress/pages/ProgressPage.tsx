import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, ClipboardCheck, Footprints, HeartPulse, Moon, Target } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Card, Loading, PageHeader } from "@/shared";
import { healthDateKey, healthDisplayValue, healthMetricValue } from "@/features/health/lib/healthMetrics";
import { progressApi } from "../api/progress.api";
import { DailyMetricsTable, type DailyMetrics } from "../components/DailyMetricsTable";
import { ProgressMetricsChart } from "../components/ProgressMetricsChart";
import { stressPredictionApi } from "../api/stressPrediction.api";

function checkIns(points: { count: number }[]) { return points.reduce((sum, point) => sum + point.count, 0); }
function format(value: number, digits = 0) { return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(value); }

function predictionErrorMessage(error: unknown) {
  if (isAxiosError(error) && error.response?.status === 404) {
    return "Dịch vụ AI chưa bật endpoint dự đoán. Hãy khởi động lại AI Service với STRESS_MODEL_ENABLED=true.";
  }
  return "Chưa hoàn tất cập nhật dự đoán. Vui lòng thử lại khi dịch vụ AI sẵn sàng. Các kết quả đã lưu vẫn được giữ lại.";
}

function Change({ current, previous }: { current: number; previous: number }) {
  if (!previous) return <span className="text-xs text-muted">Chưa đủ dữ liệu tuần trước</span>;
  const percent = Math.round(((current - previous) / previous) * 100);
  const Icon = percent > 0 ? ArrowUpRight : percent < 0 ? ArrowDownRight : ArrowRight;
  return <span className={percent > 0 ? "text-xs font-semibold text-emerald-700" : "text-xs font-semibold text-muted"}><Icon className="mr-1 inline size-4" />{Math.abs(percent)}% so với tuần trước</span>;
}

export function ProgressPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["weekly-progress"], queryFn: progressApi.get });
  const predictions = useQuery({ queryKey: ["stress-predictions"], queryFn: () => stressPredictionApi.history() });
  const generate = useMutation({
    mutationFn: stressPredictionApi.generateMissing,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["stress-predictions"] }),
  });
  const autoGenerationStarted = useRef(false);
  const generateMissing = generate.mutate;
  useEffect(() => {
    if (predictions.isSuccess && !autoGenerationStarted.current) {
      autoGenerationStarted.current = true;
      generateMissing();
    }
  }, [predictions.isSuccess, generateMissing]);
  if (query.isLoading) return <Loading />;
  if (query.isError || !query.data) return <Card className="p-8"><h1 className="text-xl font-bold">Chưa tải được tiến triển</h1><p className="mt-2 text-muted">Hãy thử lại sau ít phút. Dữ liệu gốc của bạn không bị ảnh hưởng.</p></Card>;
  const data = query.data;
  const currentCheckIns = checkIns(data.currentEmotion);
  const previousCheckIns = checkIns(data.previousEmotion);
  const steps = healthMetricValue("STEP_COUNT", data.currentHealth.STEP_COUNT);
  const previousSteps = healthMetricValue("STEP_COUNT", data.previousHealth.STEP_COUNT);
  const sleepHours = healthMetricValue("SLEEP_SESSION", data.currentHealth.SLEEP_SESSION);
  const exerciseMinutes = healthMetricValue("EXERCISE_SESSION", data.currentHealth.EXERCISE_SESSION);
  const stressPredictions = predictions.data ?? [];
  const insufficientDataDates = new Set(generate.data?.withoutDataDates ?? []);
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get("date") ?? "") ? searchParams.get("date") : null;
  const daily = new Map<string, DailyMetrics>();
  const rowFor = (date: string) => { const row = daily.get(date) ?? {}; daily.set(date, row); return row; };
  data.dailyEmotion.forEach((point) => { rowFor(healthDateKey(point.periodStart)).emotion = point; });
  data.dailyHealth.STEP_COUNT?.filter((point) => point.count > 0).forEach((point) => { rowFor(healthDateKey(point.periodStart)).steps = point.value; });
  data.dailyHealth.SLEEP_SESSION?.filter((point) => point.count > 0).forEach((point) => { rowFor(healthDateKey(point.periodStart)).sleep = healthDisplayValue("SLEEP_SESSION", point.value, point.unit); });
  data.dailyHealth.EXERCISE_SESSION?.filter((point) => point.count > 0).forEach((point) => { rowFor(healthDateKey(point.periodStart)).exercise = healthDisplayValue("EXERCISE_SESSION", point.value, point.unit); });
  stressPredictions.forEach((point) => { rowFor(point.featureDate).stress = point; });
  const dailyRows = [...daily.entries()].sort(([left], [right]) => right.localeCompare(left));
  const cards = [
    { label: "Lần check-in", value: format(currentCheckIns), icon: HeartPulse, change: <Change current={currentCheckIns} previous={previousCheckIns} />, href: "/emotion" },
    { label: "Bước chân", value: steps === null ? "Chưa có" : format(steps), icon: Footprints, change: <Change current={steps ?? 0} previous={previousSteps ?? 0} />, href: "/health" },
    { label: "Thời lượng ngủ", value: sleepHours === null ? "Chưa có" : `${format(sleepHours, 1)} giờ`, icon: Moon, href: "/health" },
    { label: "Vận động", value: exerciseMinutes === null ? "Chưa có" : `${format(exerciseMinutes)} phút`, icon: Activity, href: "/health" },
  ];
  return <div className="space-y-8">
    <PageHeader eyebrow="7 ngày gần nhất" title="Tiến triển của bạn" description="Một góc nhìn nhẹ nhàng từ những dữ liệu bạn đã chủ động ghi nhận. Đây không phải chẩn đoán hay điểm số sức khỏe." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, value, icon: Icon, change, href }) => <Link to={href} key={label}><Card className="h-full p-5 transition hover:-translate-y-0.5 hover:border-brand-300"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted">{label}</span><span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></span></div><p className="mt-5 text-2xl font-extrabold text-slate-900">{value}</p><div className="mt-2 min-h-5">{change ?? <span className="text-xs text-muted">Trong 7 ngày gần nhất</span>}</div></Card></Link>)}</div>
    <DailyMetricsTable
      rows={dailyRows}
      selectedDate={selectedDate}
      insufficientDataDates={insufficientDataDates}
      generating={generate.isPending}
      loadingPredictions={predictions.isPending}
      predictionError={predictions.isError}
    />
    <ProgressMetricsChart
      rows={dailyRows}
      selectedDate={selectedDate}
      actions={predictions.isError
        ? <Button variant="outline" onClick={() => void predictions.refetch()}>Thử tải dự đoán AI</Button>
        : <Button loading={generate.isPending} disabled={predictions.isPending} onClick={() => generate.mutate()} variant="outline">Cập nhật dự đoán AI</Button>}
      status={<div className="space-y-2">
          {predictions.isPending && <p className="text-sm text-muted" role="status">Đang tải dự đoán AI…</p>}
          {predictions.isError && <p className="text-sm text-rose-700" role="alert">Chưa tải được dự đoán AI. Các chỉ số khác vẫn hiển thị bình thường.</p>}
          {generate.isPending && <p className="text-sm text-muted" role="status">Đang tạo dự đoán cho những ngày còn thiếu…</p>}
          {generate.isError && <p className="text-sm text-rose-700" role="alert">{predictionErrorMessage(generate.error)}</p>}
          {generate.isSuccess && <p className="text-sm text-brand-700" role="status">{generate.data.created ? `Đã tạo ${generate.data.created} dự đoán mới.` : "Không có ngày nào cần tạo thêm dự đoán."}{generate.data.withoutData > 0 && ` ${generate.data.withoutData} ngày không đủ chỉ số sức khỏe để dự đoán.`}{generate.data.withoutDataDates.length > 0 && <span className="mt-1 block text-muted">Ngày thiếu chỉ số: {generate.data.withoutDataDates.map((date) => new Date(`${date}T12:00:00`).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })).join(", ")}.</span>}</p>}
      </div>}
    />
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-brand-700">Kế hoạch tự chăm sóc</p><h2 className="mt-1 text-xl font-bold">{data.carePlans.length ? `${data.carePlans.length} kế hoạch đang hoạt động` : "Chưa thiết lập kế hoạch"}</h2></div><Target className="size-6 text-brand-600" /></div>{data.carePlans.length ? <div className="mt-4 space-y-4">{data.carePlans.map((plan) => { const percent = plan.targetThisWeek ? Math.min(100, Math.round(plan.completedThisWeek * 100 / plan.targetThisWeek)) : 0; return <div key={plan.id}><div className="flex justify-between gap-3 text-sm"><b>{plan.title}</b><span>{plan.completedThisWeek}/{plan.targetThisWeek} · {percent}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} /></div></div>; })}</div> : <p className="mt-4 text-sm leading-6 text-muted">Bắt đầu bằng vài hoạt động nhỏ, phù hợp với mục tiêu hiện tại của bạn.</p>}<Link className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-700" to="/care-plan">{data.carePlans.length ? "Xem kế hoạch" : "Tạo kế hoạch"}<ArrowRight className="size-4" /></Link></Card>
      <Card className="p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-brand-700">Sàng lọc gần nhất</p><h2 className="mt-1 text-xl font-bold">{data.latestAssessment ? `${data.latestAssessment.assessmentCode} · ${data.latestAssessment.interpretationLevel.replaceAll("_", " ")}` : "Chưa có kết quả"}</h2></div><ClipboardCheck className="size-6 text-brand-600" /></div><p className="mt-4 text-sm leading-6 text-muted">{data.latestAssessment ? `Thực hiện ngày ${new Date(data.latestAssessment.createdAt).toLocaleDateString("vi-VN")}. Kết quả chỉ mang ý nghĩa sàng lọc và theo dõi.` : "Bạn có thể thực hiện một bài sàng lọc phù hợp khi cảm thấy sẵn sàng."}</p><Link className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-700" to="/assessments">Xem bài đánh giá<ArrowRight className="size-4" /></Link></Card>
    </div>
    {!currentCheckIns && !steps && !sleepHours && !exerciseMinutes && <Card className="border-dashed p-6 text-center"><h2 className="font-bold">7 ngày gần nhất chưa có nhiều dữ liệu</h2><p className="mt-2 text-sm text-muted">Hãy bắt đầu bằng một lần check-in cảm xúc. Mỗi ghi nhận nhỏ giúp bức tranh tiến triển rõ hơn.</p><Link className="mt-4 inline-flex font-bold text-brand-700" to="/emotion">Check-in ngay</Link></Card>}
  </div>;
}
