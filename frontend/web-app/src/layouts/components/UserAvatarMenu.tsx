import { useEffect, useRef, useState } from "react";
import { Bookmark, LayoutDashboard, LogOut, Settings, UserRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, cn } from "@/shared";
import { tokenStorage } from "@/shared/lib/storage";
import { authApi, useCurrentUser } from "@/features/auth";

interface UserAvatarMenuProps {
  fallback: string;
  avatarUrl?: string;
}

const menuItems = [
  { label: "Hồ sơ cá nhân", to: "/profile", icon: UserRound },
  { label: "Đã lưu", to: "/bookmarks", icon: Bookmark },
  { label: "Cài đặt", to: "/settings", icon: Settings },
];

export function UserAvatarMenu({ fallback, avatarUrl }: UserAvatarMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const isAdmin = currentUser.data?.role === "ROLE_ADMIN";

  useEffect(() => {
    if (!open) return;

    const closeWhenClickingOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", closeWhenClickingOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("mousedown", closeWhenClickingOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [open]);

  const logout = async () => {
    if (!window.confirm("Bạn có chắc muốn đăng xuất không?")) return;
    try {
      await authApi.logout();
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;
      // A revoked or expired session is already logged out on the server.
      if (status !== 401 && status !== 403) {
        // The interceptor has already shown the server/network error. Local logout
        // still has to finish so the user is never trapped in a broken session.
      }
    } finally {
      tokenStorage.clear();
      queryClient.clear();
      setOpen(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="focus-ring block rounded-full"
        aria-label="Mở menu tài khoản"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Avatar className="ring-2 ring-sky-200" fallback={fallback} src={avatarUrl} />
      </button>

      <div
        role="menu"
        className={cn(
          "absolute right-0 top-[calc(100%+12px)] z-50 w-64 origin-top-right rounded-lg border border-neutral-300 bg-white py-2 shadow-xl transition",
          open
            ? "visible translate-y-0 scale-100 opacity-100"
            : "invisible -translate-y-1 scale-95 opacity-0",
        )}
      >
        {isAdmin && (
          <>
            <Link
              role="menuitem"
              to="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-4 px-4 py-3 text-base font-semibold text-brand-700 transition hover:bg-brand-50 focus:bg-brand-50 focus:outline-none"
            >
              <LayoutDashboard className="size-5 text-brand-600" />
              Trang quản trị
            </Link>
            <div className="mx-4 my-1 h-px bg-neutral-200" />
          </>
        )}
        {menuItems.map(({ icon: Icon, label, to }) => (
          <Link
            key={to}
            role="menuitem"
            to={to}
            onClick={() => setOpen(false)}
            className="flex items-center gap-4 px-4 py-3 text-base text-slate-800 transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
          >
            <Icon className="size-5 text-slate-500" />
            {label}
          </Link>
        ))}
        <div className="mx-4 my-1 h-px bg-neutral-300" />
        <button
          type="button"
          role="menuitem"
          onClick={logout}
          className="flex w-full items-center gap-4 px-4 py-3 text-left text-base text-red-500 transition hover:bg-red-50 focus:bg-red-50 focus:outline-none"
        >
          <LogOut className="size-5" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
