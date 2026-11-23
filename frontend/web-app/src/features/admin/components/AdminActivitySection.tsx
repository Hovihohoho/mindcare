import { Activity, Clock3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/shared";
import { adminApi } from "../api/admin.api";

interface AdminActivitySectionProps {
  targetType: "USER" | "ASSESSMENT" | "AI_DOCUMENT" | "NOTIFICATION";
  description: string;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Thời gian không xác định";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function loadErrorMessage(error: unknown) {
  const response = (error as { response?: { status?: number; data?: { message?: string } } }).response;
  return response?.data?.message
    ?? (response?.status ? `Không thể tải nhật ký cập nhật (HTTP ${response.status}).` : "Không thể kết nối để tải nhật ký cập nhật.");
}

export function AdminActivitySection({ targetType, description }: AdminActivitySectionProps) {
  const logs = useQuery({
    queryKey: ["admin-audit", targetType],
    queryFn: () => adminApi.audit(0, targetType),
  });

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Activity className="size-5" /></span>
        <div>
          <h2 className="text-base font-bold text-slate-900">Nhật ký cập nhật</h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>

      {logs.isLoading ? (
        <p className="py-5 text-sm text-slate-400">Đang tải nhật ký…</p>
      ) : logs.isError ? (
        <p className="py-5 text-sm text-slate-500">{loadErrorMessage(logs.error)}</p>
      ) : logs.data?.content.length ? (
        <div className="divide-y divide-slate-100">
          {logs.data.content.slice(0, 6).map((log) => (
            <article className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-5" key={log.id}>
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-slate-800">{log.action.replaceAll("_", " ")}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {log.adminEmail || "Quản trị viên"}{log.targetId ? ` · Mã nội dung: ${log.targetId}` : ""}
                </p>
                {log.detail && <p className="mt-1 break-words text-xs leading-5 text-slate-500">{log.detail}</p>}
              </div>
              <time className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-slate-400">
                <Clock3 className="size-3.5" /> {formatTime(log.createdAt)}
              </time>
            </article>
          ))}
        </div>
      ) : (
        <div className="py-7 text-center">
          <Activity className="mx-auto size-5 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-600">Chưa có cập nhật</p>
          <p className="mt-1 text-xs text-slate-400">Các thay đổi của nội dung sẽ được ghi lại tại đây.</p>
        </div>
      )}
    </Card>
  );
}
