import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Circle, ExternalLink, Plus, Sparkles, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Card, Loading, PageHeader, cn } from "@/shared";
import { carePlanApi, type CarePlan, type CarePlanRecommendation } from "../api/carePlan.api";
import { goalLabels } from "../constants/carePlan.constants";

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function percent(plan: CarePlan) {
  return plan.targetThisWeek ? Math.min(100, Math.round(plan.completedThisWeek * 100 / plan.targetThisWeek)) : 0;
}

export function CarePlanPage() {
  const client = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const plans = useQuery({ queryKey: ["care-plans"], queryFn: carePlanApi.list });
  const templates = useQuery({ queryKey: ["care-plan-templates"], queryFn: carePlanApi.templates });
  const recommendations = useQuery({ queryKey: ["care-plan-recommendations"], queryFn: carePlanApi.recommendations });
  const selected = plans.data?.find((item) => item.id === selectedId);
  const active = useMemo(() => plans.data?.filter((item) => item.status === "ACTIVE") ?? [], [plans.data]);
  const paused = useMemo(() => plans.data?.filter((item) => item.status === "PAUSED") ?? [], [plans.data]);
  const activeCodes = useMemo(() => new Set(active.map((item) => item.templateCode)), [active]);
  const suggestedRecommendations = useMemo(() => {
    const seen = new Set<string>();
    return (recommendations.data ?? []).filter((item) => {
      if (activeCodes.has(item.templateCode) || seen.has(item.templateCode)) return false;
      seen.add(item.templateCode);
      return true;
    });
  }, [activeCodes, recommendations.data]);
  const template = templates.data?.find((item) => item.templateCode === selectedCode) ?? templates.data?.[0];
  const refresh = () => client.invalidateQueries({ queryKey: ["care-plans"] });

  const apply = useMutation({ mutationFn: carePlanApi.applyTemplate,
    onSuccess: (plan) => { setSelectedId(plan.id); setAdding(false); setSelectedCode(null); void refresh(); },
  });
  const toggle = useMutation({
    mutationFn: ({ plan, activityId, completed }: { plan: CarePlan; activityId: string; completed: boolean }) =>
      completed ? carePlanApi.undo(plan.id, activityId, localDate()) : carePlanApi.complete(plan.id, activityId, localDate()),
    onSuccess: refresh,
  });
  const status = useMutation({ mutationFn: ({ id, value }: { id: string; value: CarePlan["status"] }) => carePlanApi.status(id, value),
    onSuccess: (plan) => { void refresh(); if (plan.status !== "ACTIVE") setSelectedId(null); },
  });

  if (plans.isLoading || templates.isLoading) return <Loading />;
  if (plans.isError || templates.isError) return <Card className="p-8">Chưa tải được kế hoạch tự chăm sóc. Hãy tải lại trang.</Card>;

  if (selected) {
    const progress = percent(selected);
    return <div className="space-y-7">
      <button className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700" onClick={() => setSelectedId(null)}><ArrowLeft className="size-4" /> Quay lại kế hoạch của tôi</button>
      <PageHeader title={selected.title} description={`Mục tiêu: ${goalLabels[selected.goal]}`} />
      <Card className="p-6"><div className="flex justify-between"><div><p className="text-sm text-muted">Tiến độ tuần này · từ {selected.weekStartedOn}</p><p className="mt-2 text-2xl font-bold">{selected.completedThisWeek}/{selected.targetThisWeek}</p></div><b className="text-brand-700">{progress}%</b></div><div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-brand-500" style={{ width: `${progress}%` }} /></div>{progress === 100 && <p className="mt-3 text-sm font-semibold text-emerald-700">Đã đạt mục tiêu tuần. Kế hoạch tiếp tục; tiến độ tính lại vào thứ Hai.</p>}{selected.sourceUrl && <a className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline" href={selected.sourceUrl} target="_blank" rel="noreferrer">Nguồn kế hoạch <ExternalLink className="size-4" /></a>}</Card>
      <div className="space-y-4">{selected.activities.map((activity) => <Card className="space-y-3 p-5" key={activity.id}>
        <div className="flex items-start justify-between gap-4"><div><h2 className="font-bold">{activity.title}</h2><p className="mt-1 text-sm leading-6 text-muted">{activity.shortDescription}</p><p className="mt-2 text-sm font-semibold">{activity.estimatedMinutes ? `Khoảng ${activity.estimatedMinutes} phút · ` : ""}Mục tiêu tuần: {activity.targetPerWeek} lần · Đã thực hiện: {activity.completedThisWeek}/{activity.targetPerWeek}</p>{activity.completedThisWeek >= activity.targetPerWeek && <p className="mt-1 text-sm font-semibold text-emerald-700">Đã đạt mục tiêu hoạt động tuần này</p>}</div><button aria-label={activity.completedToday ? "Bỏ đánh dấu hôm nay" : "Đánh dấu đã làm hôm nay"} disabled={toggle.isPending} onClick={() => toggle.mutate({ plan: selected, activityId: activity.id, completed: activity.completedToday })} className={cn("focus-ring grid size-11 shrink-0 place-items-center rounded-full", activity.completedToday ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500")}>{activity.completedToday ? <Check /> : <Circle />}</button></div>
        <details className="rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer font-semibold text-brand-700">Cách thực hiện</summary><p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{activity.instructions}</p>{activity.evidenceSourceTitle && <p className="mt-3 text-sm text-muted">Nguồn: {activity.evidenceSourceTitle}</p>}{activity.evidenceSourceUrl && <a className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline" href={activity.evidenceSourceUrl} target="_blank" rel="noreferrer">Mở nguồn <ExternalLink className="size-3" /></a>}</details>
      </Card>)}</div>
      <Button variant="outline" loading={status.isPending} onClick={() => status.mutate({ id: selected.id, value: "PAUSED" })}>Tạm dừng kế hoạch</Button>
    </div>;
  }

  if (adding) return <div className="space-y-7">
    <button className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700" onClick={() => setAdding(false)}><ArrowLeft className="size-4" /> Quay lại kế hoạch của tôi</button>
    <PageHeader title="Thêm kế hoạch" description="Chọn một kế hoạch đã được xây dựng và xem hướng dẫn trước khi áp dụng." />
    {active.length >= 2 && <Card className="border-amber-200 bg-amber-50 p-4 text-sm">Bạn đang có tối đa 2 kế hoạch đang hoạt động. Hãy tạm dừng một kế hoạch trước khi thêm kế hoạch mới.</Card>}
    {apply.isError && <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">{apply.error instanceof Error ? apply.error.message : "Không thể áp dụng kế hoạch."}</Card>}
    {status.isError && <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">{status.error instanceof Error ? status.error.message : "Không thể cập nhật trạng thái kế hoạch."}</Card>}
    {!!suggestedRecommendations.length && <RecommendationPanel items={suggestedRecommendations} onChoose={(code) => setSelectedCode(code)} />}
    <div className="grid gap-4 sm:grid-cols-2">{templates.data?.map((item) => {
      const inUse = activeCodes.has(item.templateCode);
      return <button key={item.templateCode} disabled={inUse || active.length >= 2} onClick={() => setSelectedCode(item.templateCode)} className={cn("focus-ring rounded-2xl border p-5 text-left", selectedCode === item.templateCode ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100" : "border-line bg-white", (inUse || active.length >= 2) && "cursor-not-allowed opacity-60")}><div className="flex justify-between"><Target className="size-6 text-brand-600" />{inUse && <span className="text-sm font-semibold text-emerald-700">Đang sử dụng</span>}</div><b className="mt-3 block">{item.title}</b><p className="mt-2 text-sm leading-6 text-muted">{item.description}</p><p className="mt-3 text-xs text-muted">{item.activities.length} hoạt động · phiên bản {item.templateVersion}</p></button>;
    })}</div>
    {template && <Card className="space-y-4 p-5"><h2 className="font-bold">Nội dung hoạt động</h2>{template.activities.map((item) => <details key={item.activityCode} className="border-b border-line pb-3"><summary className="cursor-pointer">{item.title} · khoảng {item.estimatedMinutes} phút · {item.targetPerWeek} lần/tuần</summary><p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">{item.instructions}</p><a className="mt-2 inline-flex text-sm font-semibold text-brand-700 underline" href={item.evidenceSourceUrl} target="_blank" rel="noreferrer">Nguồn: {item.evidenceSourceTitle}</a></details>)}<p className="text-xs text-muted">{template.limitation}</p><Button disabled={active.length >= 2 || activeCodes.has(template.templateCode)} loading={apply.isPending} onClick={() => apply.mutate(template.templateCode)}>Áp dụng kế hoạch</Button></Card>}
  </div>;

  return <div className="space-y-7">
    <PageHeader title="Kế hoạch của tôi" description="Theo dõi riêng tiến độ của tối đa hai kế hoạch đang hoạt động." />
    <Button disabled={active.length >= 2} onClick={() => setAdding(true)}><Plus className="mr-2 size-4" /> Thêm kế hoạch</Button>
    {active.length >= 2 && <p className="text-sm text-muted">Bạn đang có tối đa 2 kế hoạch đang hoạt động. Hãy tạm dừng một kế hoạch trước khi thêm kế hoạch mới.</p>}
    {!!suggestedRecommendations.length && <RecommendationPanel items={suggestedRecommendations} onChoose={(code) => { setSelectedCode(code); setAdding(true); }} />}
    {active.length === 0 && <Card className="border-dashed p-8 text-center text-muted">Chưa có kế hoạch hoạt động. Thêm kế hoạch để bắt đầu.</Card>}
    <div className="grid gap-4 sm:grid-cols-2">{active.map((plan) => <PlanCard key={plan.id} plan={plan} onOpen={() => setSelectedId(plan.id)} />)}</div>
    {!!paused.length && <section className="space-y-3"><h2 className="font-bold">Đang tạm dừng</h2>{paused.map((plan) => <div className="flex items-center justify-between rounded-xl border border-line p-4" key={plan.id}><span>{plan.title}</span><Button variant="outline" disabled={active.length >= 2 || status.isPending} onClick={() => status.mutate({ id: plan.id, value: "ACTIVE" })}>Tiếp tục</Button></div>)}</section>}
  </div>;
}

function RecommendationPanel({ items, onChoose }: { items: CarePlanRecommendation[]; onChoose: (templateCode: string) => void }) {
  return <Card className="border-amber-200 bg-amber-50/70 p-5">
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700"><Sparkles className="size-5" /></span>
      <div className="min-w-0">
        <h2 className="font-bold text-slate-800">Gợi ý từ dữ liệu sức khỏe gần đây</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">Đây là gợi ý tự theo dõi dựa trên benchmark, không phải chẩn đoán. Hãy xem nội dung trước khi tự chọn áp dụng.</p>
      </div>
    </div>
    <div className="mt-4 space-y-3">
      {items.map((item) => <div className="rounded-xl border border-amber-200 bg-white p-4" key={item.templateCode}>
        <p className="text-sm leading-6 text-slate-700">{item.message}</p>
        {item.reasons.length > 1 && <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-600">{item.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={() => onChoose(item.templateCode)}>Xem kế hoạch gợi ý</Button>
          <a className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline" href={item.benchmarkSourceUrl} rel="noreferrer" target="_blank">Xem nguồn benchmark <ExternalLink className="size-3" /></a>
        </div>
      </div>)}
    </div>
  </Card>;
}

function PlanCard({ plan, onOpen }: { plan: CarePlan; onOpen: () => void }) {
  const value = percent(plan);
  return <Card className="p-5"><p className="text-sm text-muted">{goalLabels[plan.goal]}</p><h2 className="mt-1 text-lg font-bold">{plan.title}</h2><p className="mt-3 font-semibold">{plan.completedThisWeek}/{plan.targetThisWeek} · {value}%</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-brand-500" style={{ width: `${value}%` }} /></div><p className="mt-2 text-sm text-muted">{value === 100 ? "Mục tiêu tuần đã đạt" : "Đang thực hiện"}</p>{plan.sourceUrl && <a className="mt-3 inline-flex items-center gap-1 text-sm text-brand-700 underline" href={plan.sourceUrl} target="_blank" rel="noreferrer">Nguồn: {plan.sourceTitle ?? "Xem nguồn"} <ExternalLink className="size-3" /></a>}<button className="mt-4 block font-semibold text-brand-700 underline" onClick={onOpen}>Xem kế hoạch</button></Card>;
}
