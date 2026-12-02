import { Activity } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/shared";
import { adminApi } from "../api/admin.api";
import { AdminAuditEntries } from "./AdminAuditEntries";
import { AdminPagination } from "./AdminPagination";
import { ADMIN_PAGE_SIZE } from "../lib/pagination";

interface AdminActivitySectionProps {
  targetType?: "USER" | "ASSESSMENT" | "AI_DOCUMENT" | "NOTIFICATION";
  description: string;
}

function loadErrorMessage(error: unknown) {
  const response = (error as { response?: { status?: number; data?: { message?: string } } }).response;
  return response?.data?.message
    ?? (response?.status ? `Không thể tải nhật ký cập nhật (HTTP ${response.status}).` : "Không thể kết nối để tải nhật ký cập nhật.");
}

export function AdminActivitySection({ targetType, description }: AdminActivitySectionProps) {
  const [page, setPage] = useState(0);
  const logs = useQuery({
    queryKey: ["admin-audit", targetType ?? "ALL", page, ADMIN_PAGE_SIZE],
    queryFn: () => adminApi.audit(page, targetType),
  });
  const entries = logs.data?.content.filter((log) => !targetType || log.targetType === targetType) ?? [];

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
      ) : entries.length ? (
        <AdminAuditEntries logs={entries} />
      ) : (
        <div className="py-7 text-center">
          <Activity className="mx-auto size-5 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-600">Chưa có cập nhật</p>
          <p className="mt-1 text-xs text-slate-400">Các thay đổi của nội dung sẽ được ghi lại tại đây.</p>
        </div>
      )}
      <AdminPagination label="nhật ký cập nhật" page={page} totalPages={logs.data?.totalPages ?? page + 1} disabled={logs.isFetching} onPageChange={setPage} />
    </Card>
  );
}
