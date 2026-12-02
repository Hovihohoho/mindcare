/* Hallmark · pre-emit critique: P5 H5 E4 S5 R5 V4
 * genre: modern-minimal · theme: existing MindCare · tone: friendly · structure: account directory
 */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, LockKeyhole, Search, ShieldCheck, Trash2, UnlockKeyhole, UserRound, UsersRound } from "lucide-react";
import type { AuthUser, UserRole } from "@/features/auth";
import { Avatar, Button, Card, Input, Loading, PageHeader } from "@/shared";
import { adminApi } from "../api/admin.api";
import { AdminActivitySection } from "../components/AdminActivitySection";
import { AdminPagination } from "../components/AdminPagination";
import { ADMIN_PAGE_SIZE } from "../lib/pagination";

function errorMessage(error: unknown) {
  return (error as { response?: { data?: { message?: string } } })
    .response?.data?.message ?? "Không thể thực hiện thao tác. Vui lòng thử lại.";
}

type AccountAction = { user: AuthUser } & (
  | { type: "role"; role: UserRole }
  | { type: "active" }
  | { type: "delete" }
);

function initials(name: string) {
  return name.trim().split(/\s+/).slice(-2).map((part) => part[0]).join("");
}

export function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const users = useQuery({
    queryKey: ["admin-users", search, page, ADMIN_PAGE_SIZE],
    queryFn: () => adminApi.users(search, page),
  });
  const changeAccount = useMutation({
    mutationFn: async (action: AccountAction) => {
      if (action.type === "role") await adminApi.setRole(action.user.id, action.role);
      else if (action.type === "active") await adminApi.setActive(action.user.id, !action.user.active);
      else await adminApi.deleteUser(action.user.id);
    },
    onMutate: () => { setActionError(null); setSuccess(null); },
    onSuccess: async (_, action) => {
      const result = await users.refetch();
      await queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
      if (result.data) setPage((value) => Math.min(value, Math.max(0, result.data.totalPages - 1)));
      const verb = action.type === "delete" ? "Đã xóa tài khoản" : action.type === "role" ? "Đã cập nhật vai trò của" : action.user.active ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản";
      setSuccess(`${verb} ${action.user.fullName}.`);
    },
    onError: (error) => setActionError(errorMessage(error)),
  });

  function confirmAction(action: AccountAction) {
    if (changeAccount.isPending) return;
    const identity = `“${action.user.fullName}” (${action.user.email})`;
    const message = action.type === "delete"
      ? `Bạn có chắc muốn xóa vĩnh viễn tài khoản ${identity}? Dữ liệu tài khoản sẽ không thể khôi phục.`
      : action.type === "role"
        ? `Đổi vai trò của ${identity} thành ${action.role === "ROLE_ADMIN" ? "Quản trị viên" : "Người sử dụng"}?`
        : `${action.user.active ? "Khóa" : "Mở khóa"} tài khoản ${identity}?`;
    if (window.confirm(message)) changeAccount.mutate(action);
  }

  const accounts = users.data?.content ?? [];
  const total = users.data?.totalElements ?? 0;
  const first = total ? page * ADMIN_PAGE_SIZE + 1 : 0;
  const last = total ? first + accounts.length - 1 : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Người dùng" description="Quản lý tài khoản và quyền truy cập của từng thành viên." />
      {actionError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{actionError}</p>}
      {success && <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><Check className="mt-0.5 size-4 shrink-0" />{success}</p>}
      <Card className="min-w-0 overflow-hidden shadow-sm">
        <div className="flex flex-col gap-5 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-slate-900">Danh sách tài khoản</h2>
              {users.data && <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold tabular-nums text-slate-600">{total.toLocaleString("vi-VN")}</span>}
            </div>
            <p className="mt-1.5 text-sm text-slate-500">{search ? "Kết quả theo tên hoặc email bạn tìm kiếm." : "Thông tin, vai trò và trạng thái truy cập."}</p>
          </div>
          <div className="w-full min-w-0 lg:max-w-sm">
            <Input
              id="admin-user-search"
              aria-label="Tìm theo tên hoặc email"
              leading={<Search className="size-4" />}
              placeholder="Tìm tên hoặc email…"
              type="search"
              className="h-11 bg-slate-50/80"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(0); }}
            />
          </div>
        </div>
        <div className="hidden grid-cols-[minmax(0,1fr)_200px_140px_160px] gap-5 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs font-semibold text-slate-500 xl:grid" aria-hidden="true">
          <span>Thành viên</span><span>Vai trò</span><span>Trạng thái</span><span className="text-right">Thao tác</span>
        </div>
        {users.isLoading ? <div className="grid min-h-64 place-items-center"><Loading /></div> : users.isError ? (
          <div className="px-5 py-12 text-center" role="alert"><p className="font-semibold text-slate-800">Chưa tải được danh sách người dùng</p><p className="mt-2 text-sm text-slate-500">Vui lòng kiểm tra kết nối và thử lại.</p><Button className="mt-5" variant="outline" onClick={() => void users.refetch()}>Thử lại</Button></div>
        ) : !accounts.length ? (
          <div className="px-5 py-12 text-center">
            <UsersRound className="mx-auto size-8 text-slate-400" strokeWidth={1.5} />
            <h3 className="mt-4 font-semibold text-slate-800">{search ? "Không tìm thấy tài khoản" : "Chưa có người dùng"}</h3>
            <p className="mt-2 text-sm text-slate-500">{search ? "Thử tìm bằng tên khác hoặc địa chỉ email." : "Các tài khoản mới sẽ xuất hiện tại đây."}</p>
            {search && <Button className="mt-5" variant="outline" onClick={() => { setSearch(""); setPage(0); }}>Xóa tìm kiếm</Button>}
          </div>
        ) : (
          <ul aria-label="Danh sách người dùng" className="divide-y divide-slate-100">
            {accounts.map((user) => {
              const RoleIcon = user.role === "ROLE_ADMIN" ? ShieldCheck : UserRound;
              const pending = changeAccount.isPending && changeAccount.variables.user.id === user.id;
              return <li className="grid min-w-0 gap-4 px-5 py-5 transition-colors hover:bg-slate-50/60 sm:grid-cols-2 sm:px-6 xl:grid-cols-[minmax(0,1fr)_200px_140px_160px] xl:items-center xl:gap-5 xl:py-4" key={user.id} aria-busy={pending}>
                <div className="flex min-w-0 items-center gap-3 sm:col-span-2 xl:col-span-1">
                  <Avatar fallback={initials(user.fullName)} src={user.avatarUrl ?? undefined} className={user.role === "ROLE_ADMIN" ? "size-11 bg-brand-50 text-brand-700" : "size-11 bg-slate-100 text-slate-600"} />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="mt-1 break-all text-xs leading-5 text-slate-500">{user.email}</p>
                  </div>
                </div>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-xs text-slate-500 xl:sr-only">Vai trò</span>
                  <span className="relative block">
                    <RoleIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <select
                      aria-label={`Vai trò của ${user.fullName}`}
                      className="focus-ring w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 transition hover:border-brand-500 active:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      value={user.role}
                      disabled={changeAccount.isPending}
                      onChange={(event) => {
                        const role = event.target.value as UserRole;
                        event.target.value = user.role;
                        if (role !== user.role) confirmAction({ type: "role", user, role });
                      }}
                    >
                      <option value="ROLE_USER">Người sử dụng</option>
                      <option value="ROLE_ADMIN">Quản trị viên</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  </span>
                </label>
                <div className="flex items-center sm:pt-5 xl:pt-0">
                  <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium ${user.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                    <span className={`size-1.5 rounded-full ${user.active ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {user.active ? "Đang hoạt động" : "Đã khóa"}
                  </span>
                </div>
                <div className="flex items-center gap-1 border-t border-slate-100 pt-3 sm:col-span-2 sm:justify-end xl:col-span-1 xl:border-0 xl:pt-0">
                  <Button type="button" size="sm" variant="ghost" className="whitespace-nowrap rounded-lg px-3 active:bg-slate-200"
                    disabled={changeAccount.isPending} loading={pending && changeAccount.variables.type === "active"}
                    leftIcon={user.active ? <LockKeyhole className="size-4" /> : <UnlockKeyhole className="size-4" />}
                    aria-label={`${user.active ? "Khóa" : "Mở khóa"} tài khoản ${user.fullName}`}
                    onClick={() => confirmAction({ type: "active", user })}>
                    {user.active ? "Khóa" : "Mở khóa"}
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700 active:bg-rose-100"
                    disabled={changeAccount.isPending} loading={pending && changeAccount.variables.type === "delete"}
                    aria-label={`Xóa tài khoản ${user.fullName}`} title="Xóa tài khoản"
                    onClick={() => confirmAction({ type: "delete", user })}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                {pending && <p role="status" className="text-xs text-brand-700 sm:col-span-2 xl:col-span-4">Đang cập nhật tài khoản…</p>}
              </li>;
            })}
          </ul>
        )}
        <div className="border-t border-slate-100 px-5 sm:px-6">
          {users.data && total > 0 && <p className="pt-4 text-xs tabular-nums text-slate-500">Hiển thị {first}–{last} trong {total.toLocaleString("vi-VN")} tài khoản</p>}
          <AdminPagination label="người dùng" page={page} totalPages={users.data?.totalPages ?? page + 1} disabled={users.isFetching || changeAccount.isPending} onPageChange={setPage} />
        </div>
      </Card>
      <AdminActivitySection targetType="USER" description="Lịch sử khóa, mở khóa, phân quyền và xóa tài khoản." />
    </div>
  );
}
