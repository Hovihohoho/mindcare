import { PageHeader } from "@/shared";
import { AdminActivitySection } from "../components/AdminActivitySection";

export function AdminAuditPage() {
  return <div className="space-y-6"><PageHeader title="Nhật ký thao tác admin" description="Theo dõi các thay đổi quan trọng." /><AdminActivitySection description="Lịch sử thao tác trên toàn hệ thống." /></div>;
}
