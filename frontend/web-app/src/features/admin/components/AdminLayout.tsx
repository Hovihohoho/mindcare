import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  BrainCircuit,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import { authApi } from "@/features/auth";
import { Logo, cn } from "@/shared";
import { tokenStorage } from "@/shared/lib/storage";

const links = [
  ["/admin", "Tổng quan", LayoutDashboard],
  ["/admin/users", "Người dùng", Users],
  ["/admin/content", "Nội dung", FileText],
  ["/admin/ai-documents", "Tài liệu AI", BrainCircuit],
  ["/admin/notifications", "Thông báo", Bell],
] as const;

export function AdminLayout() {
  const navigate = useNavigate();

  async function logout() {
    if (!window.confirm("Bạn có chắc muốn đăng xuất không?")) return;
    try {
      await authApi.logout();
    } catch {
      // Local logout must still complete if the server session already expired.
    } finally {
      tokenStorage.clear();
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="admin-shell min-h-screen bg-[#f5f8fb] text-slate-900 lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="admin-sidebar border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-5 lg:block lg:px-6 lg:py-7">
          <Link aria-label="MindCare admin" className="inline-flex items-center" to="/admin">
            <Logo />
          </Link>
          <span className="admin-mode-badge hidden items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 lg:inline-flex">
            <ShieldCheck className="size-3.5 text-brand-600" /> Quản trị
          </span>
        </div>

        <div className="hidden px-6 pb-3 pt-2 lg:block">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Không gian làm việc</p>
        </div>
        <nav aria-label="Điều hướng quản trị" className="admin-nav flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-4">
          {links.map(([to, label, Icon]) => (
            <NavLink
              className={({ isActive }) => cn(
                "admin-nav-link group flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 lg:w-full lg:px-3.5 lg:py-3",
                isActive
                  ? "bg-brand-50 text-brand-700 shadow-[inset_3px_0_0_#05749a]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-950",
              )}
              end={to === "/admin"}
              key={to}
              to={to}
            >
              <Icon className="size-[18px] shrink-0" strokeWidth={1.9} />
              <span className="whitespace-nowrap">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden space-y-2 border-t border-slate-100 p-4 lg:block">
          <Link className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-950" to="/">
            <Home className="size-[18px] text-brand-600" strokeWidth={1.9} />
            Về trang chủ
          </Link>
          <button className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-left text-sm font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={logout} type="button">
            <LogOut className="size-[18px]" strokeWidth={1.9} />
            Đăng xuất
          </button>
        </div>
        <div className="hidden items-center gap-3 border-t border-slate-100 px-6 py-4 lg:flex">
          <div className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand-700"><Activity className="size-4" /></div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-800">MindCare Console</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Quản lý hệ thống</p>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="admin-topbar flex min-h-14 items-center justify-between border-b border-slate-200/80 bg-white/80 px-5 md:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-500">MindCare</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-700">Khu vực quản trị</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck className="size-4 text-brand-600" />
            Phiên quản trị
          </div>
        </header>
        <main className="admin-main mx-auto w-full max-w-[1500px] px-5 py-7 md:px-8 md:py-9 lg:px-10 lg:py-10">
          <Outlet />
        </main>
        <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 px-5 py-4 text-[11px] text-slate-400 md:px-8 lg:px-10">
          <span>MindCare · Không gian quản trị</span>
          <div className="flex gap-4 lg:hidden">
            <Link className="min-h-0 hover:text-slate-700" to="/">Trang chủ</Link>
            <button className="min-h-0 hover:text-rose-700" onClick={logout} type="button">Đăng xuất</button>
          </div>
        </div>
      </div>
    </div>
  );
}
