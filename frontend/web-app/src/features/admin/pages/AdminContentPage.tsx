import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Button, Card, getApiErrorMessage, Loading, PageHeader } from "@/shared";
import { adminApi } from "../api/admin.api";
import { AdminActivitySection } from "../components/AdminActivitySection";

export function AdminContentPage() {
  const [message, setMessage] = useState("");
  const queryClient = useQueryClient();
  const assessments = useQuery({ queryKey: ["admin-assessments"], queryFn: adminApi.assessments });

  async function runAction(action: () => Promise<void>, success: string) {
    setMessage("");
    try {
      await action();
      await assessments.refetch();
      await queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
      setMessage(success);
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Không thể thực hiện thao tác. Vui lòng thử lại."));
    }
  }

  if (assessments.isLoading) return <Loading />;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Bài đánh giá tâm lý"
        description="Quản lý trạng thái xuất bản của các bài đánh giá. Tài liệu AI được quản lý riêng trong mục Tài liệu AI."
      />

      {message && <p aria-live="polite" className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800">{message}</p>}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Danh sách bài đánh giá</h2>
            <p className="mt-1 text-sm text-slate-500">Xuất bản bài đã lưu trữ hoặc lưu trữ bài đang phát hành.</p>
          </div>
          <span className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">{assessments.data?.length ?? 0} bài</span>
        </div>

        {assessments.data?.length ? (
          <div className="divide-y divide-slate-100">
            {assessments.data.map((item) => {
              const status = item.status.toUpperCase();
              const isPublished = status === "PUBLISHED";
              const isArchived = status === "ARCHIVED";

              return (
                <div className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center" key={item.id}>
                  <div className="min-w-0">
                    <p className="break-words text-sm font-bold text-slate-900">{item.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{item.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>Phiên bản {item.version}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${isPublished ? "bg-emerald-50 text-emerald-700" : isArchived ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      disabled={isPublished}
                      onClick={() => { void runAction(() => adminApi.publishAssessment(item.id, item.title), "Đã xuất bản bài đánh giá."); }}
                      variant="outline"
                    >
                      Xuất bản
                    </Button>
                    <Button
                      disabled={isArchived}
                      onClick={() => { void runAction(() => adminApi.archiveAssessment(item.id, item.title), "Đã lưu trữ bài đánh giá."); }}
                      variant="outline"
                    >
                      Lưu trữ
                    </Button>
                    {isArchived && (
                      <Button
                        leftIcon={<Trash2 className="size-4" />}
                        onClick={() => {
                          if (window.confirm(`Xóa bài đánh giá “${item.title}”? Bài sẽ bị ẩn khỏi danh sách, còn kết quả lịch sử vẫn được giữ.`)) {
                            void runAction(() => adminApi.deleteAssessment(item.id, item.title), "Đã xóa bài đánh giá khỏi danh mục.");
                          }
                        }}
                        variant="danger"
                      >
                        Xóa
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">Chưa có bài đánh giá nào.</p>
        )}
      </Card>
      <AdminActivitySection targetType="ASSESSMENT" description="Lịch sử xuất bản, lưu trữ và xóa bài đánh giá." />
    </div>
  );
}
