import { useMutation, useQuery } from "@tanstack/react-query";
import { Bot, CheckCircle2, ExternalLink, ShieldAlert, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Card, Loading, PageHeader } from "@/shared";
import { askAssessmentReview } from "@/features/ai-chat/api/chat.api";
import { acceptAiChatConsent, getAiChatConsent } from "@/features/ai-chat/api/chat.api";
import { assessmentApi } from "../api/assessment.api";
import { resultInterpretation } from "../utils/riskLevel";
import { assessmentReviewQuestion, resultSummary } from "../utils/resultSummary";

export function AssessmentResultPage() {
  const [params] = useSearchParams();
  const resultId = params.get("resultId") ?? "";
  return <AssessmentResultContent key={resultId} resultId={resultId} />;
}

function AssessmentResultContent({ resultId }: { resultId: string }) {
  const result = useQuery({
    queryKey: ["assessment-result", resultId],
    queryFn: () => assessmentApi.result(resultId),
    enabled: Boolean(resultId),
  });
  const alert = useQuery({
    queryKey: ["risk-alert", resultId],
    queryFn: () => assessmentApi.analyzeRisk(resultId),
    enabled: Boolean(result.data),
    staleTime: Infinity,
  });
  const evidence = useQuery({
    queryKey: ["assessment-evidence", result.data?.assessmentCode],
    queryFn: () => assessmentApi.detail(result.data!.assessmentCode),
    enabled: Boolean(result.data?.assessmentCode),
  });
  const aiReview = useMutation({
    mutationFn: async () => {
      const assessment = result.data;
      if (!assessment) throw new Error("Không tìm thấy kết quả đánh giá.");
      return askAssessmentReview(assessmentReviewQuestion(assessment), {
        code: assessment.assessmentCode,
        totalScore: assessment.totalScore,
        normalizedScore: assessment.normalizedScore,
        interpretationLevel: resultInterpretation(assessment),
      });
    },
  });
  const aiConsent = useQuery({ queryKey: ["ai-chat-consent"], queryFn: getAiChatConsent });
  const acceptConsent = useMutation({ mutationFn: acceptAiChatConsent, onSuccess: () => void aiConsent.refetch() });

  if (result.isLoading) return <Loading />;
  if (!result.data) {
    return <p className="rounded-xl bg-rose-50 p-4 text-rose-700">Không tìm thấy kết quả đánh giá.</p>;
  }

  const item = result.data;
  const summary = resultSummary(item);
  const needsSupport = summary.hasSafetySignal || alert.data?.sourceResultId === resultId;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Hoàn thành đánh giá"
        title="Kết quả bài đánh giá"
        description={`${summary.name} · ${item.assessmentCode}. Cùng hiểu kết quả và chọn một bước phù hợp với bạn.`}
      />
      {alert.data?.sourceResultId === resultId && (
        <Card className="border-amber-300 bg-amber-50 p-6 text-amber-950" role="alert">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-1 size-6 shrink-0" />
            <div>
              <h2 className="font-extrabold">Bạn nên ưu tiên tìm sự hỗ trợ</h2>
              <p className="mt-2 leading-7">{alert.data.triggerReason}</p>
              <p className="mt-3 text-sm">Thông tin này dựa trên bài bạn vừa làm. Hãy trao đổi trực tiếp với chuyên gia để được hỗ trợ phù hợp.</p>
              {evidence.data?.evidence && <a className="mt-3 inline-flex items-center gap-1 font-semibold underline" href={evidence.data.evidence.sourceUrl} rel="noreferrer" target="_blank">Kiểm chứng thang đo: {evidence.data.evidence.sourceTitle}<ExternalLink className="size-4" /></a>}
            </div>
          </div>
        </Card>
      )}
      <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <Card className="p-6 md:p-8">
          <p className="text-sm font-bold text-brand-700">Kết quả này có ý nghĩa gì?</p>
          <h2 className="mt-3 text-2xl font-bold leading-snug text-slate-900">{summary.title}</h2>
          <p className="mt-4 text-sm leading-7 text-slate-600">{summary.explanation}</p>
          <div className="mt-6 border-t border-line pt-5">
            <p className="text-xs font-semibold text-muted">Điểm của bạn · {item.assessmentCode}</p>
            <p className="mt-2 text-3xl font-bold text-brand-900">{summary.score}{summary.maximum && <span className="ml-1 text-base font-normal text-muted">/ {summary.maximum}</span>}</p>
            <p className="mt-2 text-xs leading-5 text-muted">{summary.scoreMeaning}</p>
          </div>
          <p className="mt-5 text-xs leading-5 text-muted">Bài đánh giá giúp bạn hiểu mình hơn, không thay thế kết luận của chuyên gia.</p>
        </Card>
        <Card className="p-6 md:p-8">
          <p className="text-sm font-bold text-brand-700">Bước tiếp theo</p>
          <h2 className="mt-1 text-xl font-extrabold">{needsSupport ? "Tìm người đồng hành với bạn" : "Bạn có thể bắt đầu từ đây"}</h2>
          <div className="mt-6 space-y-4">
            {summary.nextSteps.map((text, index) => (
              <div className="rounded-xl bg-slate-50 p-4" key={text}>
                <Sparkles className="size-5 text-brand-600" />
                <h3 className="mt-3 font-bold">Gợi ý {index + 1}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <details className="rounded-xl border border-line bg-white px-6 py-2">
        <summary className="focus-ring flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-brand-700">Xem cách tính điểm và nguồn tham khảo</summary>
        <div className="space-y-3 pb-4 pt-2 text-sm leading-6 text-muted">
          <p>{item.assessmentCode} · Phiên bản {item.assessmentVersion}. Điểm gốc: {item.totalScore}.{item.assessmentCode === "WHO-5" && ` Điểm hiển thị được đổi sang thang 100: ${item.totalScore} × 4 = ${summary.score}.`}</p>
          {item.recommendations.length > 0 && <div><p className="font-semibold">Gợi ý kèm kết quả:</p><ul className="mt-2 list-disc space-y-1 pl-5">{item.recommendations.map((text) => <li key={text}>{text}</li>)}</ul></div>}
          {item.screeningNotice && <p>{item.screeningNotice}</p>}
          {evidence.data?.evidence && <a className="inline-flex items-start gap-1 font-semibold text-brand-700 underline" href={evidence.data.evidence.sourceUrl} rel="noreferrer" target="_blank">{evidence.data.evidence.sourceTitle}<ExternalLink className="mt-1 size-4 shrink-0" /></a>}
        </div>
      </details>
      {alert.isLoading ? (
        <Card className="p-5 text-sm text-muted">Đang kiểm tra các tín hiệu cần ưu tiên an toàn…</Card>
      ) : needsSupport ? (
        <Card className="border-amber-200 bg-amber-50 p-5">
          <h2 className="font-bold text-amber-950">Ưu tiên thông tin an toàn</h2>
          <p className="mt-2 text-sm leading-6 text-amber-900">Có tín hiệu trong bài cần được quan tâm. Hãy ưu tiên trao đổi với người bạn tin tưởng hoặc chuyên gia; nhận xét của AI không thay thế sự hỗ trợ trực tiếp này.</p>
        </Card>
      ) : alert.isError ? (
        <Card className="p-5"><p className="text-sm text-muted">Chưa kiểm tra được thông tin hỗ trợ cần thiết. Kết quả của bạn đã được lưu.</p><Button variant="outline" className="mt-3" onClick={() => void alert.refetch()}>Thử lại</Button></Card>
      ) : (
        <Card className="p-6 md:p-8">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Bot className="size-6" /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-brand-700">Hiểu thêm về bài vừa làm</p>
              <h2 className="mt-1 text-xl font-extrabold">AI giải thích kết quả của bạn</h2>
              <p className="mt-2 leading-7 text-muted">Giải thích điểm {summary.score}{summary.maximum ? `/${summary.maximum}` : ""} của bài {item.assessmentCode} và gợi ý bước tiếp theo phù hợp.</p>
            </div>
          </div>
          {!aiReview.data && <div className="mt-5">
            {aiConsent.data?.accepted
              ? <Button loading={aiReview.isPending} onClick={() => aiReview.mutate()}>Giải thích kết quả với AI</Button>
              : <Button loading={acceptConsent.isPending || aiConsent.isLoading} onClick={() => acceptConsent.mutate()}>Đồng ý để tiếp tục với AI</Button>}
            <p className="mt-3 text-xs leading-5 text-muted">Tên bài, điểm số, tóm tắt kết quả và gợi ý hiện có sẽ được gửi tới nhà cung cấp AI do MindCare cấu hình, đồng thời lưu trong lịch sử tối đa 365 ngày. Bạn có thể xóa dữ liệu AI trong trang Hồ sơ.</p>
            {acceptConsent.isError && <p className="mt-3 text-sm text-rose-700">Chưa thể ghi nhận lựa chọn của bạn. Vui lòng thử lại.</p>}
          </div>}
          {aiReview.isError && <p className="mt-3 text-sm text-rose-700" role="alert">Chưa thể tạo lời giải thích lúc này. Bạn có thể thử lại sau.</p>}
          {aiReview.data && <div className="mt-6 rounded-xl bg-slate-50 p-5"><p className="whitespace-pre-line leading-7 text-slate-700">{aiReview.data.answer}</p>{aiReview.data.sources.length > 0 && <div className="mt-5 border-t border-slate-200 pt-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Nguồn tham khảo</p><ol className="mt-2 space-y-2 text-sm">{aiReview.data.sources.map((source) => <li key={source.id ?? source.sourceUrl}><a className="inline-flex items-start gap-1 font-semibold text-brand-700 underline" href={source.sourceUrl} rel="noreferrer" target="_blank">[{source.citationNumber}] {source.title}<ExternalLink className="mt-1 size-3.5 shrink-0" /></a></li>)}</ol></div>}</div>}
          {aiReview.data?.sources.length === 0 && <Button variant="outline" className="mt-4" loading={aiReview.isPending} onClick={() => aiReview.mutate()}>Thử giải thích lại</Button>}
        </Card>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Link to="/care-plan"><Button leftIcon={<CheckCircle2 className="size-4" />} variant="outline">Xem kế hoạch tự chăm sóc</Button></Link>
        <Link to="/assessments"><Button variant="outline">Về thư viện</Button></Link>
      </div>
    </div>
  );
}
