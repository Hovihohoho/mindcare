import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  BrainCircuit,
  FileText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { adminApi } from "../api/admin.api";
import { AdminPagination } from "../components/AdminPagination";
import { ADMIN_PAGE_SIZE } from "../lib/pagination";

const quickLinks = [
  { to: "/admin/users", label: "Quản lý người dùng", detail: "Tài khoản và phân quyền", icon: Users, tone: "blue" },
  { to: "/admin/content", label: "Kho nội dung", detail: "Bài đánh giá và kiến thức", icon: FileText, tone: "green" },
  { to: "/admin/ai-documents", label: "Tài liệu AI", detail: "Theo dõi dữ liệu trợ lý", icon: BrainCircuit, tone: "violet" },
  { to: "/admin/notifications", label: "Gửi thông báo", detail: "Cập nhật đến người dùng", icon: Bell, tone: "amber" },
] as const;

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Thời gian không xác định";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function AdminDashboardPage() {
  const [page, setPage] = useState(0);
  const stats = useQuery({ queryKey: ["admin-dashboard"], queryFn: adminApi.dashboard });
  const audit = useQuery({ queryKey: ["admin-audit", "ALL", page, ADMIN_PAGE_SIZE], queryFn: () => adminApi.audit(page) });

  const totalUsers = stats.data?.totalUsers ?? 0;
  const activeUsers = stats.data?.activeUsers ?? 0;
  const inactiveUsers = Math.max(totalUsers - activeUsers, 0);
  const activeRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const today = new Intl.DateTimeFormat("vi-VN", { dateStyle: "full" }).format(new Date());

  return (
    <div className="space-y-8 md:space-y-9">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <p className="mb-2 text-sm font-semibold text-brand-700">Khu vực quản trị</p>
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-slate-950 md:text-[2.15rem]">Tổng quan hệ thống</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 md:text-base">Theo dõi tình hình hoạt động và truy cập nhanh các công cụ quản lý.</p>
        </div>
        <p className="w-fit rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-500">{today}</p>
      </header>

      <section aria-label="Tóm tắt người dùng" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Tổng người dùng"
          value={stats.isLoading || stats.isError ? "—" : totalUsers.toLocaleString("vi-VN")}
          note="Tất cả tài khoản đã đăng ký"
          icon={Users}
          iconClass="bg-brand-50 text-brand-700"
          badge="Toàn bộ"
        />
        <MetricCard
          label="Đang hoạt động"
          value={stats.isLoading || stats.isError ? "—" : activeUsers.toLocaleString("vi-VN")}
          note="Tài khoản có thể truy cập"
          icon={Activity}
          iconClass="bg-emerald-50 text-emerald-700"
          badge={`${activeRate}% tổng số`}
        />
        <MetricCard
          label="Đã tạm khóa"
          value={stats.isLoading || stats.isError ? "—" : inactiveUsers.toLocaleString("vi-VN")}
          note="Tính từ tổng và số đang hoạt động"
          icon={ShieldCheck}
          iconClass="bg-amber-50 text-amber-700"
          badge="Hiện tại"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">Truy cập nhanh</h2>
            <p className="mt-1 text-sm text-slate-500">Đi thẳng đến các khu vực quản lý.</p>
            </div>
            <span className="text-xs font-medium text-slate-400">Công cụ quản trị</span>
          </div>
          <div className="grid sm:grid-cols-2">
            {quickLinks.map(({ to, label, detail, icon: Icon, tone }, index) => (
              <Link
                className={`group flex min-h-[112px] items-center gap-4 p-5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 sm:px-6 ${index < 2 ? "border-b border-slate-100" : ""} ${index % 2 === 0 ? "sm:border-r sm:border-slate-100" : ""}`}
                key={to}
                to={to}
              >
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone === "blue" ? "bg-brand-50 text-brand-700" : tone === "green" ? "bg-emerald-50 text-emerald-700" : tone === "violet" ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700"}`}>
                  <Icon className="size-5" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-800 group-hover:text-brand-700">{label}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">{detail}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">Hoạt động gần đây</h2>
              <p className="mt-1 text-sm text-slate-500">Cập nhật mới nhất trên toàn hệ thống.</p>
            </div>
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500">Toàn hệ thống</span>
          </div>
          <div className="px-5 sm:px-6">
            {audit.isLoading ? (
              <p className="py-6 text-sm text-slate-400">Đang tải hoạt động…</p>
            ) : audit.isError ? (
              <p className="py-6 text-sm text-slate-500">Chưa thể tải cập nhật. Hãy tải lại trang để thử lại.</p>
            ) : audit.data?.content.length ? (
              <div className="divide-y divide-slate-100">
                {audit.data.content.map((log) => (
                  <article className="flex gap-3 py-4" key={log.id}>
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-500"><Activity className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <p className="break-words text-sm font-semibold text-slate-800">{log.action}</p>
                        <time className="text-[11px] text-slate-400">{formatTime(log.createdAt)}</time>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">{log.adminEmail || "Quản trị viên"} · {log.targetType}{log.targetId ? ` · ${log.targetId}` : ""}</p>
                      {log.detail && <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{log.detail}</p>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-slate-50 text-slate-400"><Activity className="size-4" /></span>
                <p className="mt-3 text-sm font-semibold text-slate-700">Chưa có hoạt động</p>
                <p className="mt-1 text-xs text-slate-500">Các thao tác quản trị sẽ xuất hiện tại đây.</p>
              </div>
            )}
            <AdminPagination label="hoạt động gần đây" page={page} totalPages={audit.data?.totalPages ?? page + 1} disabled={audit.isFetching} onPageChange={setPage} />
          </div>
        </div>
      </section>

      <section aria-label="Tỷ lệ hoạt động" className="rounded-2xl border border-slate-200 bg-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Tình trạng tài khoản</h2>
            <p className="mt-1 text-sm text-slate-500">Tỷ lệ tài khoản đang có quyền truy cập hệ thống.</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <span className="size-2 rounded-full bg-emerald-500" />
            {stats.isLoading ? "Đang tải" : stats.isError ? "Chưa có dữ liệu" : `${activeRate}% đang hoạt động`}
          </div>
        </div>
        <div aria-label={`Tỷ lệ hoạt động ${activeRate}%`} className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="img">
          <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${stats.isLoading || stats.isError ? 0 : activeRate}%` }} />
        </div>
      </section>
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  note: string;
  icon: typeof Users;
  iconClass: string;
  badge: string;
}

function MetricCard({ label, value, note, icon: Icon, iconClass, badge }: MetricCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <span className={`flex size-11 items-center justify-center rounded-xl ${iconClass}`}><Icon className="size-5" strokeWidth={1.9} /></span>
        <span className="inline-flex items-center rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500">{badge}</span>
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
      <p className="mt-2 text-xs text-slate-400">{note}</p>
    </article>
  );
}
