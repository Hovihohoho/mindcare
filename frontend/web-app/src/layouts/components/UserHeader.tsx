import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { Button, Logo, cn } from "@/shared";
import { userNavigation } from "@/shared/constants/navigation";
import { useCurrentUser } from "@/features/auth";
import { UserAvatarMenu } from "./UserAvatarMenu";
import { HeaderSearch } from "@/features/search";
import { NotificationPopover } from "@/features/notification";

export function UserHeader() {
  const [open, setOpen] = useState(false);
  const currentUser = useCurrentUser();
  const isGuest = currentUser.isSuccess && currentUser.data === null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-cyan-100/80 shadow-sm backdrop-blur-md">
      <div className="page-container flex h-20 items-center gap-2 sm:gap-4">
        <Logo className="[&>img]:w-32 sm:[&>img]:w-40" />
        <nav className="mx-auto hidden items-center gap-4 xl:flex" aria-label="Điều hướng chính">
          {userNavigation.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) =>
              cn("focus-ring whitespace-nowrap rounded-lg py-2 text-sm transition", isActive ? "font-bold text-slate-600" : "text-slate-500 hover:text-brand-700")
            }>{item.label}</NavLink>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 xl:ml-0">
          <HeaderSearch />
          <span className="mx-1 h-8 w-px bg-slate-300/40" />
          {currentUser.data ? (
            <>
              <NotificationPopover />
              <span className="hidden sm:block"><UserAvatarMenu avatarUrl={currentUser.data?.avatarUrl ?? undefined} fallback={currentUser.data?.fullName ?? "MT"} /></span>
            </>
          ) : isGuest && (
            <>
              <Link className="hidden sm:block" to="/login"><Button className="px-4 text-brand-700" variant="ghost">Đăng nhập</Button></Link>
              <Link className="hidden sm:block" to="/register"><Button className="h-12 px-6">Đăng ký</Button></Link>
            </>
          )}
        </div>
        <button className="focus-ring grid size-11 shrink-0 place-items-center rounded-lg text-brand-700 xl:hidden" onClick={() => setOpen((value) => !value)} aria-label={open ? "Đóng menu" : "Mở menu"} aria-expanded={open} aria-controls="mobile-navigation">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav id="mobile-navigation" className="border-t border-line bg-white px-5 py-4 xl:hidden" aria-label="Điều hướng chính">
          {userNavigation.map(({ icon: Icon, ...item }) => (
            <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-brand-50">
              <Icon className="size-4 text-brand-600" />{item.label}
            </NavLink>
          ))}
          {isGuest && <div className="mt-3 flex gap-2 border-t border-line pt-3">
            <Link className="flex-1" to="/login"><Button className="w-full" variant="outline">Đăng nhập</Button></Link>
            <Link className="flex-1" to="/register"><Button className="w-full">Đăng ký</Button></Link>
          </div>}
        </nav>
      )}
    </header>
  );
}
