import { Button } from "@/shared";
import { ADMIN_PAGE_SIZE } from "../lib/pagination";

interface AdminPaginationProps {
  page: number;
  totalPages?: number;
  hasNext?: boolean;
  disabled?: boolean;
  onPageChange: (page: number) => void;
  label: string;
}

export function AdminPagination({ page, totalPages, hasNext, disabled, onPageChange, label }: AdminPaginationProps) {
  const canGoNext = totalPages === undefined ? Boolean(hasNext) : page + 1 < totalPages;
  return (
    <nav aria-label={`Phân trang ${label}`} className="flex flex-wrap items-center justify-between gap-3 py-4">
      <p aria-live="polite" className="text-xs text-slate-500">
        Trang {page + 1}{totalPages === undefined ? "" : ` / ${Math.max(1, totalPages)}`} · {ADMIN_PAGE_SIZE} mục/trang
      </p>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" disabled={disabled || page === 0} onClick={() => onPageChange(page - 1)} aria-label={`Trang trước: ${label}`}>Trước</Button>
        <Button type="button" size="sm" variant="outline" disabled={disabled || !canGoNext} onClick={() => onPageChange(page + 1)} aria-label={`Trang sau: ${label}`}>Sau</Button>
      </div>
    </nav>
  );
}
