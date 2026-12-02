import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Button, Card, EmptyState, getApiErrorMessage, Input, Loading, PageHeader } from "@/shared";
import { adminApi } from "../api/admin.api";
import { AdminActivitySection } from "../components/AdminActivitySection";
import { AdminPagination } from "../components/AdminPagination";
import { paginateItems } from "../lib/pagination";

export function AdminAiDocumentsPage() {
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();
  const docs = useQuery({
    queryKey: ["admin-ai-documents"],
    queryFn: adminApi.documents,
    refetchInterval: (query) => query.state.data?.some((doc) => doc.processingStatus === "PROCESSING") ? 2000 : false,
  });
  const upload = useMutation({
    mutationFn: ({ file, title, sourceUrl }: { file: File; title?: string; sourceUrl: string }) => adminApi.uploadDocument(file, title, sourceUrl),
    onSuccess: () => {
      setPage(0);
      setMessage("Đã tải tài liệu. Hãy kiểm tra nguồn rồi cho phép AI sử dụng.");
      void docs.refetch();
      void queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
    },
    onError: () => setMessage("Không thể tải tài liệu. Tệp phải là TXT, PDF hoặc DOCX và có đường dẫn HTTPS."),
  });

  async function run(action: () => Promise<void>, success: string, confirmation: string) {
    if (!window.confirm(confirmation)) return;
    setMessage("");
    try {
      await action();
      await docs.refetch();
      await queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
      setMessage(success);
    }
    catch (error) { setMessage(getApiErrorMessage(error, "Không thể thực hiện thao tác với tài liệu.")); }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || !file.size) return setMessage("Vui lòng chọn tài liệu.");
    if (upload.isPending) return;
    if (!window.confirm(`Tải lên tài liệu “${String(data.get("title") || file.name)}”?\nTệp: ${file.name}\nNguồn: ${String(data.get("sourceUrl") || "")}`)) return;
    upload.mutate({ file, title: String(data.get("title") || "") || undefined, sourceUrl: String(data.get("sourceUrl") || "") }, { onSuccess: () => form.reset() });
  }

  const documentPage = paginateItems(docs.data ?? [], page);
  if (docs.isLoading) return <Loading />;
  return <div className="space-y-7">
    <PageHeader title="Nguồn kiến thức của AI" description="Mỗi tài liệu cần có đường dẫn chứng minh. Hãy mở nguồn để kiểm tra trước khi cho phép AI sử dụng." />
    {message && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">{message}</p>}
    <Card className="p-6">
      <h2 className="text-xl font-bold">Thêm tài liệu</h2>
      <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={submit}>
        <Input accept=".txt,.pdf,.docx" label="Tệp tài liệu" name="file" type="file" required />
        <Input label="Tên tài liệu" name="title" />
        <Input className="md:col-span-2" label="Đường dẫn nguồn chứng minh" name="sourceUrl" type="url" required />
        <Button className="w-fit" loading={upload.isPending}>Tải tài liệu</Button>
      </form>
    </Card>
    {!docs.data?.length && <EmptyState title="Chưa có tài liệu" />}
    <div className="space-y-3">{documentPage.items.map((doc) => {
      const approved = doc.reviewStatus === "APPROVED";
      const enabled = approved && doc.processingStatus === "READY" && doc.active;
      const statusLabel = enabled
        ? "Được AI sử dụng"
        : approved
          ? doc.processingStatus === "FAILED"
            ? "Đã duyệt · Lỗi lập chỉ mục"
            : doc.processingStatus === "PROCESSING"
              ? "Đã duyệt · Đang lập chỉ mục"
              : "Đã duyệt · Chưa sẵn sàng"
          : doc.reviewStatus === "REJECTED"
            ? "Đã từ chối"
            : "Chờ duyệt";
      return <Card className="p-5" key={doc.id}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold">{doc.title}</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${enabled ? "bg-emerald-100 text-emerald-700" : approved ? "bg-sky-100 text-sky-700" : doc.reviewStatus === "REJECTED" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{statusLabel}</span>
            </div>
            {doc.publisher && <p className="mt-2 text-sm text-muted">Nguồn: {doc.publisher}</p>}
            <a className="mt-2 inline-flex items-center gap-1 break-all text-sm font-semibold text-brand-700 underline" href={doc.sourceUrl} rel="noreferrer" target="_blank">Mở nguồn chứng minh<ExternalLink className="size-4 shrink-0" /></a>
            {doc.processingError && <p className="mt-2 text-sm text-rose-700">{doc.processingError}</p>}
            <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-brand-700">Xem nội dung tài liệu</summary><p className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{doc.content}</p></details>
          </div>
          <div className="flex flex-wrap gap-2">
            {enabled ? (
              <Button onClick={() => { void run(() => adminApi.disableDocument(doc.id, doc.title), "Đã ngừng sử dụng tài liệu.", `Ngừng cho phép AI sử dụng tài liệu “${doc.title}”?`); }} variant="outline">Ngừng sử dụng</Button>
            ) : (
              <Button
                disabled={doc.processingStatus === "PROCESSING"}
                onClick={() => { void run(() => adminApi.enableDocument(doc.id, doc.title), approved ? "Đã gửi yêu cầu lập chỉ mục lại." : "Đã xác nhận và cho phép AI sử dụng tài liệu.", approved ? `Lập chỉ mục lại tài liệu “${doc.title}”?` : `Xác nhận đã kiểm tra nguồn và cho phép AI sử dụng tài liệu “${doc.title}”?`); }}
              >
                {approved ? doc.processingStatus === "PROCESSING" ? "Đang lập chỉ mục…" : "Thử lập chỉ mục lại" : "Cho phép AI sử dụng"}
              </Button>
            )}
            <Button onClick={() => { void run(() => adminApi.deleteDocument(doc.id, doc.title), "Đã xóa tài liệu.", `Xóa tài liệu “${doc.title}”?`); }} variant="outline">Xóa</Button>
          </div>
        </div>
      </Card>;
    })}</div>
    <AdminPagination label="tài liệu AI" page={documentPage.page} totalPages={documentPage.totalPages} disabled={docs.isFetching} onPageChange={setPage} />
    <AdminActivitySection targetType="AI_DOCUMENT" description="Lịch sử tải lên, duyệt và xử lý tài liệu AI." />
  </div>;
}
