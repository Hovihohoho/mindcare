import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, Loading, Textarea, cn } from "@/shared";
import { emotionApi } from "../api/emotion.api";
import { EmotionHistoryIcon, EmotionPicker } from "../components/EmotionPicker";
import { EmotionTrendChart } from "../components/EmotionTrendChart";
import { emotionOptions } from "../constants/emotion.constants";
import type { EmotionLevel } from "../types/emotion.types";

const rangeTo = new Date();
const rangeFrom = new Date(rangeTo);
rangeFrom.setDate(rangeFrom.getDate() - 7);

export function EmotionDiaryPage() {
  const queryClient = useQueryClient();
  const [emotion, setEmotion] = useState<EmotionLevel>();
  const [note, setNote] = useState("");
  const [energyLevel, setEnergyLevel] = useState<number>();
  const [stressLevel, setStressLevel] = useState<number>();
  const [sleepQuality, setSleepQuality] = useState<number>();
  const [showDetails, setShowDetails] = useState(false);
  const [saved, setSaved] = useState(false);
  const history = useQuery({
    queryKey: ["emotion-history", rangeFrom.toISOString(), rangeTo.toISOString()],
    queryFn: () => emotionApi.history(rangeFrom.toISOString(), rangeTo.toISOString()),
  });
  const trends = useQuery({
    queryKey: ["emotion-trends", rangeFrom.toISOString(), rangeTo.toISOString()],
    queryFn: () => emotionApi.trends(rangeFrom.toISOString(), rangeTo.toISOString()),
  });
  const createJournal = useMutation({
    mutationFn: () => emotionApi.create({ emotionType: emotion!, content: note.trim(), energyLevel, stressLevel, sleepQuality }),
    onSuccess: async () => {
      setEmotion(undefined);
      setNote("");
      setEnergyLevel(undefined);
      setStressLevel(undefined);
      setSleepQuality(undefined);
      setShowDetails(false);
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["emotion-history"] });
      await queryClient.invalidateQueries({ queryKey: ["emotion-trends"] });
    },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-6">
        <Card className="p-8">
          <h1 className="text-3xl font-bold text-slate-900">Nhật ký cảm xúc</h1>
          <p className="mt-4 text-lg text-slate-500">Chọn một cảm xúc — chỉ mất vài giây. Bạn có thể thêm chi tiết nếu muốn.</p>
          <div className="mt-8 max-w-[680px]"><EmotionPicker value={emotion} onChange={(value) => { setEmotion(value); setSaved(false); }} /></div>
          <div className="mt-7">
            <button aria-expanded={showDetails} className="focus-ring min-h-11 rounded-lg text-sm font-semibold text-brand-700 underline" onClick={() => setShowDetails((value) => !value)} type="button">{showDetails ? "Ẩn chi tiết tùy chọn" : "Thêm năng lượng, căng thẳng hoặc giấc ngủ (tùy chọn)"}</button>
          </div>
          {showDetails && <div className="mt-3 rounded-2xl bg-slate-50 p-4 sm:p-5">
            <div className="grid gap-5 md:grid-cols-3">
              <RatingField label="Năng lượng" value={energyLevel} onChange={setEnergyLevel} low="Rất thấp" high="Rất cao" />
              <RatingField label="Căng thẳng" value={stressLevel} onChange={setStressLevel} low="Rất ít" high="Rất nhiều" />
              <RatingField label="Giấc ngủ" value={sleepQuality} onChange={setSleepQuality} low="Rất kém" high="Rất tốt" />
            </div>
          </div>}
          {showDetails && <div className="mt-5">
            <Textarea
              label="Viết thêm về ngày hôm nay"
              placeholder="Hãy chia sẻ những gì đang diễn ra..."
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>}
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="outline" onClick={() => { setEmotion(undefined); setNote(""); setEnergyLevel(undefined); setStressLevel(undefined); setSleepQuality(undefined); }}>Hủy</Button>
            <Button disabled={!emotion} loading={createJournal.isPending} onClick={() => createJournal.mutate()}>Lưu nhật ký</Button>
          </div>
          {createJournal.isError && <p className="mt-4 text-sm text-rose-700">Không thể lưu nhật ký. Vui lòng thử lại.</p>}
          {saved && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status">Bạn đã dành một chút thời gian cho mình hôm nay.</p>}
        </Card>
        <Card className="p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Xu hướng cảm xúc trong tuần</h2>
            <span className="rounded-full bg-slate-100 px-4 py-2 text-brand-700">7 ngày qua</span>
          </div>
          {trends.isLoading ? <Loading label="Đang tải xu hướng…" /> : trends.isError ? <RetryState label="Chưa thể tải xu hướng cảm xúc." onRetry={() => void trends.refetch()} /> : <EmotionTrendChart points={trends.data ?? []} />}
        </Card>
      </div>
      <Card className="h-fit p-8">
        <h2 className="text-2xl font-semibold">Lịch sử gần đây</h2>
        {history.isLoading ? <Loading label="Đang tải lịch sử…" /> : history.isError ? <RetryState label="Chưa thể tải lịch sử check-in." onRetry={() => void history.refetch()} /> : (
          <div className="mt-6 divide-y divide-line">
            {history.data?.items.slice(0, 5).map((item) => {
              const option = emotionOptions.find((entry) => entry.value === item.emotionType);
              return (
                <article className="flex gap-4 py-5 first:pt-0" key={item.id}>
                  <EmotionHistoryIcon option={option} />
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-4">
                      <b>{option?.label ?? item.emotionType}</b>
                      <span className="whitespace-nowrap text-xs text-muted">{new Date(item.createdAt).toLocaleString("vi-VN")}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-slate-500">{item.content || "Không có ghi chú"}</p>
                    {(item.energyLevel || item.stressLevel || item.sleepQuality) && <p className="mt-2 text-xs text-muted">Năng lượng {item.energyLevel ?? "–"}/5 · Căng thẳng {item.stressLevel ?? "–"}/5 · Giấc ngủ {item.sleepQuality ?? "–"}/5</p>}
                  </div>
                </article>
              );
            })}
            {history.data?.items.length === 0 && <p className="py-8 text-center text-sm text-muted">Chưa có nhật ký.</p>}
          </div>
        )}
        <Link className="mt-6 block text-center text-sm font-semibold text-brand-700" to="/emotion/history">Xem tất cả lịch sử</Link>
      </Card>
    </div>
  );
}

function RetryState({ label, onRetry }: { label: string; onRetry: () => void }) {
  return <div className="mt-5 rounded-xl bg-rose-50 p-5 text-center"><p className="text-sm font-semibold text-rose-700">{label}</p><Button className="mt-3" onClick={onRetry} size="sm" variant="outline">Thử lại</Button></div>;
}

function RatingField({ label, value, onChange, low, high }: { label: string; value?: number; onChange: (value: number) => void; low: string; high: string }) {
  return <fieldset><legend className="text-sm font-semibold text-slate-700">{label} <span className="font-normal text-muted">(không bắt buộc)</span></legend><div className="mt-2 flex gap-2">{[1, 2, 3, 4, 5].map((score) => <button aria-label={`${label}: ${score} trên 5`} aria-pressed={value === score} className={cn("focus-ring grid size-11 place-items-center rounded-full border text-sm font-semibold", value === score ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-slate-600")} key={score} onClick={() => onChange(score)} type="button">{score}</button>)}</div><div className="mt-1 flex justify-between text-[11px] text-muted"><span>{low}</span><span>{high}</span></div></fieldset>;
}
