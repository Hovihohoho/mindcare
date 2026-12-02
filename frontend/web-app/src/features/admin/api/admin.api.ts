import { httpClient, type ApiResponse } from "@/shared";
import type { AuthUser, UserRole } from "@/features/auth";
import { ADMIN_PAGE_SIZE } from "../lib/pagination";

export interface Page<T> { content: T[]; totalElements: number; totalPages: number; number: number; size: number }
export interface DashboardStats { totalUsers: number; activeUsers: number }
export interface AuditLog {
  id: string;
  adminName?: string;
  adminEmail?: string;
  action: string;
  targetType: string;
  targetId?: string;
  detail?: string;
  targetLabel?: string;
  beforeValue?: string;
  afterValue?: string;
  createdAt: string;
}
export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  sourceUrl?: string;
  documentType?: string;
  active: boolean;
  originalFilename?: string;
  mimeType?: string;
  fileSize?: number;
  processingStatus?: "PENDING_REVIEW" | "PROCESSING" | "READY" | "FAILED" | "REJECTED";
  processingError?: string;
  indexedAt?: string;
  publisher?: string;
  publicationYear?: number;
  sourceTier: "A" | "B" | "C" | "D" | "UNRATED";
  reviewStatus: "DRAFT" | "NEEDS_REVIEW" | "APPROVED" | "REJECTED" | "EXPIRED";
  reviewedBy?: string;
  reviewedAt?: string;
  evidenceScope?: string;
  limitation?: string;
}
export interface AssessmentAdmin { id: string; code: string; title: string; status: string; version: number }
export interface AssessmentPage { items: AssessmentAdmin[]; nextCursor: string | null; hasMore: boolean }

async function recordAdminAudit(action: string, targetType: string, targetId: string, detail?: string,
  beforeValue?: string, afterValue?: string) {
  const section = targetType === "AI_DOCUMENT" ? "Tài liệu AI" : "Nội dung / Bài đánh giá";
  const targetLabel = `${section} / ${detail || targetId}`;
  try {
    await httpClient.post("/api/auth/admin/management/audit-logs", {
      action, targetType, targetId, detail, targetLabel, beforeValue, afterValue,
    });
  } catch {
    // Keep the primary action successful if the cross-service audit write is unavailable.
  }
}

function assessmentState(status?: string) {
  const labels: Record<string, string> = { DRAFT: "Bản nháp", PUBLISHED: "Đã xuất bản", ARCHIVED: "Đã lưu trữ" };
  return status ? labels[status.toUpperCase()] || status : undefined;
}

function documentState(doc: KnowledgeDocument) {
  const labels: Record<string, string> = {
    PENDING_REVIEW: "Chờ duyệt", PROCESSING: "Đang lập chỉ mục", READY: "Sẵn sàng", FAILED: "Xử lý thất bại",
    REJECTED: "Đã từ chối", DRAFT: "Bản nháp", NEEDS_REVIEW: "Cần xem xét", APPROVED: "Đã duyệt", EXPIRED: "Hết hạn",
  };
  return [doc.active ? "Đang sử dụng" : "Chưa sử dụng", doc.reviewStatus && (labels[doc.reviewStatus] || doc.reviewStatus),
    doc.processingStatus && (labels[doc.processingStatus] || doc.processingStatus)].filter(Boolean).join(" · ");
}

async function getDocument(id: string) {
  const { data } = await httpClient.get<ApiResponse<KnowledgeDocument>>(`/api/ai/documents/${id}`);
  return data.data;
}

export const adminApi = {
  async dashboard() {
    const { data } = await httpClient.get<ApiResponse<DashboardStats>>("/api/auth/admin/management/dashboard");
    return data.data;
  },
  async users(search = "", page = 0) {
    const { data } = await httpClient.get<ApiResponse<Page<AuthUser>>>("/api/auth/admin/management/users", { params: { search, page, size: ADMIN_PAGE_SIZE } });
    return data.data;
  },
  async setActive(id: string, active: boolean) {
    const { data } = await httpClient.patch<ApiResponse<AuthUser>>(`/api/auth/admin/management/users/${id}/active`, { active });
    return data.data;
  },
  async setRole(id: string, role: UserRole) {
    const { data } = await httpClient.patch<ApiResponse<AuthUser>>(`/api/auth/admin/management/users/${id}/role`, { role });
    return data.data;
  },
  async deleteUser(id: string) {
    await httpClient.delete(`/api/auth/admin/management/users/${id}`);
  },
  async audit(page = 0, targetType?: string) {
    const { data } = await httpClient.get<ApiResponse<Page<AuditLog>>>("/api/auth/admin/management/audit-logs", {
      params: { page, size: ADMIN_PAGE_SIZE, targetType },
    });
    // Keep tab boundaries even while an older backend is being restarted.
    return targetType
      ? { ...data.data, content: data.data.content.filter((log) => log.targetType === targetType) }
      : data.data;
  },
  async broadcast(title: string, content: string, actionUrl?: string) {
    const { data } = await httpClient.post<ApiResponse<number>>("/api/auth/notifications/admin/broadcast", { title, content, actionUrl });
    return data.data;
  },
  async documents() {
    const { data } = await httpClient.get<ApiResponse<KnowledgeDocument[]>>("/api/ai/documents");
    return data.data;
  },
  async createDocument(payload: { title: string; content: string; sourceUrl: string; documentType?: string; active?: boolean }) {
    const { data } = await httpClient.post<ApiResponse<KnowledgeDocument>>("/api/ai/documents", payload);
    await recordAdminAudit("CREATE_AI_DOCUMENT", "AI_DOCUMENT", data.data.id, data.data.title, "Chưa có tài liệu", documentState(data.data));
    return data.data;
  },
  async uploadDocument(file: File, title?: string, sourceUrl?: string) {
    const form = new FormData();
    form.append("file", file);
    if (title) form.append("title", title);
    if (sourceUrl) form.append("sourceUrl", sourceUrl);
    form.append("documentType", "KNOWLEDGE");
    const { data } = await httpClient.post<ApiResponse<KnowledgeDocument>>("/api/ai/documents/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    await recordAdminAudit("UPLOAD_AI_DOCUMENT", "AI_DOCUMENT", data.data.id, data.data.title, "Chưa có tài liệu", documentState(data.data));
    return data.data;
  },
  async deleteDocument(id: string, title?: string) {
    const before = await getDocument(id);
    await httpClient.delete(`/api/ai/documents/${id}`);
    await recordAdminAudit("DELETE_AI_DOCUMENT", "AI_DOCUMENT", id, before.title || title, documentState(before), "Đã xóa tài liệu");
  },
  async reindexDocument(id: string, title?: string) {
    const before = await getDocument(id);
    const { data } = await httpClient.post<ApiResponse<KnowledgeDocument>>(`/api/ai/documents/${id}/reindex`);
    await recordAdminAudit("REINDEX_AI_DOCUMENT", "AI_DOCUMENT", id, before.title || title, documentState(before), documentState(data.data));
  },
  async enableDocument(id: string, title?: string) {
    const before = await getDocument(id);
    const { data } = await httpClient.post<ApiResponse<KnowledgeDocument>>(`/api/ai/documents/${id}/enable`, undefined, { timeout: 90_000 });
    await recordAdminAudit("ENABLE_AI_DOCUMENT", "AI_DOCUMENT", id, before.title || title, documentState(before), documentState(data.data));
  },
  async disableDocument(id: string, title?: string) {
    const before = await getDocument(id);
    const { data } = await httpClient.post<ApiResponse<KnowledgeDocument>>(`/api/ai/documents/${id}/reject`);
    await recordAdminAudit("DISABLE_AI_DOCUMENT", "AI_DOCUMENT", id, before.title || title, documentState(before), documentState(data.data));
  },
  async assessments(cursor?: string) {
    const { data } = await httpClient.get<AssessmentPage>("/api/v1/admin/assessments", { params: { limit: ADMIN_PAGE_SIZE, cursor } });
    return data;
  },
  async publishAssessment(id: string, title?: string, status?: string) {
    await httpClient.post(`/api/v1/admin/assessments/${id}:publish`);
    await recordAdminAudit("PUBLISH_ASSESSMENT", "ASSESSMENT", id, title, assessmentState(status), "Đã xuất bản");
  },
  async archiveAssessment(id: string, title?: string, status?: string) {
    await httpClient.post(`/api/v1/admin/assessments/${id}:archive`);
    await recordAdminAudit("ARCHIVE_ASSESSMENT", "ASSESSMENT", id, title, assessmentState(status), "Đã lưu trữ");
  },
  async deleteAssessment(id: string, title?: string, status?: string) {
    await httpClient.delete(`/api/v1/admin/assessments/${id}`);
    await recordAdminAudit("DELETE_ASSESSMENT", "ASSESSMENT", id, title, assessmentState(status), "Đã xóa khỏi danh mục");
  },
};
