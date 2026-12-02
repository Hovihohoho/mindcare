import type { AuditLog } from "../api/admin.api";

const sections: Record<string, string> = {
  USER: "Người dùng", ASSESSMENT: "Nội dung / Bài đánh giá", AI_DOCUMENT: "Tài liệu AI", NOTIFICATION: "Thông báo",
};
const fields: Record<string, string> = {
  CHANGE_ROLE: "Vai trò", LOCK_USER: "Trạng thái", UNLOCK_USER: "Trạng thái",
};

function legacyAfter(log: AuditLog) {
  if (log.action === "CHANGE_ROLE") {
    return log.detail === "ROLE_ADMIN" ? "Quản trị viên" : log.detail === "ROLE_USER" ? "Người sử dụng" : undefined;
  }
  const values: Record<string, string> = {
    LOCK_USER: "Đã khóa", UNLOCK_USER: "Hoạt động", DELETE_USER: "Đã xóa tài khoản",
    PUBLISH_ASSESSMENT: "Đã xuất bản", ARCHIVE_ASSESSMENT: "Đã lưu trữ",
    DELETE_ASSESSMENT: "Đã xóa khỏi danh mục", DELETE_AI_DOCUMENT: "Đã xóa tài liệu",
  };
  return values[log.action];
}

function location(log: AuditLog) {
  if (log.targetType === "USER") {
    const target = log.targetLabel
      ?.replace(/^Người dùng \/ /, "")
      .replace(/ \/ (Vai trò|Trạng thái)$/, "")
      .replace(/ \(([^()\s]+@[^()\s]+)\)$/, " | $1");
    return `Người dùng: ${target || "Tài khoản chưa xác định"}`;
  }
  if (log.targetLabel) return log.targetLabel;
  return [sections[log.targetType] || log.targetType, log.detail, fields[log.action]].filter(Boolean).join(" / ");
}

function changeValue(log: AuditLog, value?: string) {
  if (!value || log.action !== "CHANGE_ROLE") return value;
  const roles: Record<string, string> = {
    ROLE_USER: "Người dùng", "Người sử dụng": "Người dùng", "Người dùng": "Người dùng",
    ROLE_ADMIN: "Quản trị viên", "Quản trị viên": "Quản trị viên",
  };
  return `Role: ${roles[value] || value}`;
}

export function AdminAuditEntries({ logs }: { logs: AuditLog[] }) {
  return (
    <div className="divide-y divide-slate-100">
      {logs.map((log) => (
        <dl className="grid gap-4 py-5 text-sm sm:grid-cols-2 xl:grid-cols-4 xl:gap-6" key={log.id}>
          <div className="min-w-0">
            <dt className="text-xs font-semibold text-slate-500">Người thực hiện</dt>
            <dd className="mt-2 break-words font-semibold text-slate-900">{log.adminName || "Chưa được ghi nhận"}</dd>
            <dd className="mt-1 break-words text-slate-500">{log.adminEmail || "Chưa được ghi nhận"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="h-4"><span className="sr-only">Đối tượng</span></dt>
            <dd className="mt-2 break-words text-slate-800">{location(log)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-semibold text-slate-500">Trước thay đổi</dt>
            <dd className="mt-2 whitespace-pre-wrap break-words text-slate-600">{changeValue(log, log.beforeValue) || "Bản ghi cũ không lưu giá trị trước"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-semibold text-slate-500">Sau thay đổi</dt>
            <dd className="mt-2 whitespace-pre-wrap break-words text-slate-800">{changeValue(log, log.afterValue || legacyAfter(log)) || "Chưa được ghi nhận"}</dd>
          </div>
        </dl>
      ))}
    </div>
  );
}
