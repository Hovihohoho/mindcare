import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { ADMIN_PAGE_SIZE, paginateItems } = await server.ssrLoadModule("/src/features/admin/lib/pagination.ts");
  assert.equal(ADMIN_PAGE_SIZE, 10);
  for (const count of [0, 10, 11, 23]) {
    const items = Array.from({ length: count }, (_, id) => ({ id }));
    const pages = Array.from({ length: Math.max(1, Math.ceil(count / 10)) }, (_, page) => paginateItems(items, page));
    assert.deepEqual(pages.flatMap((page) => page.items), items, "Every item appears once across pages");
    assert.ok(pages.every((page) => page.items.length <= 10));
    assert.equal(paginateItems(items, 99).page, Math.max(0, pages.length - 1), "Deleting the last item clamps to a valid page");
  }

  const { adminApi } = await server.ssrLoadModule("/src/features/admin/api/admin.api.ts");
  const { httpClient } = await server.ssrLoadModule("/src/shared/api/httpClient.ts");
  const all = Array.from({ length: 23 }, (_, id) => ({ id: String(id) }));
  const auditLogs = all.map((item) => ({ ...item, targetType: "USER", adminName: "Admin", adminEmail: "admin@example.test", action: "CHANGE_ROLE", beforeValue: "Người sử dụng", afterValue: "Quản trị viên" }));
  httpClient.defaults.adapter = async (config) => {
    let data;
    if (config.url.endsWith("/assessments")) {
      assert.equal(config.params.limit, 10);
      const offset = Number(config.params.cursor || 0);
      data = { items: all.slice(offset, offset + 10), nextCursor: offset + 10 < all.length ? String(offset + 10) : null, hasMore: offset + 10 < all.length };
    } else {
      assert.equal(config.params.size, 10);
      const page = config.params.page;
      const isAudit = config.url.endsWith("/audit-logs");
      if (isAudit) assert.equal(config.params.targetType, "USER");
      const items = isAudit ? auditLogs : all;
      data = { data: { content: items.slice(page * 10, (page + 1) * 10), number: page, size: 10, totalElements: 23, totalPages: 3 } };
    }
    return { data, status: 200, statusText: "OK", headers: {}, config };
  };
  for (const load of [adminApi.users.bind(null, ""), (page) => adminApi.audit(page, "USER")]) {
    const pages = await Promise.all([0, 1, 2].map(load));
    assert.deepEqual(pages.map((page) => page.content.length), [10, 10, 3]);
    assert.equal(new Set(pages.flatMap((page) => page.content.map((item) => item.id))).size, 23);
  }
  const first = await adminApi.assessments();
  const second = await adminApi.assessments(first.nextCursor);
  const last = await adminApi.assessments(second.nextCursor);
  assert.deepEqual([first.items.length, second.items.length, last.items.length], [10, 10, 3]);
  assert.equal(new Set([...first.items, ...second.items, ...last.items].map((item) => item.id)).size, 23);
  assert.equal(last.hasMore, false);

  const { AdminPagination } = await server.ssrLoadModule("/src/features/admin/components/AdminPagination.tsx");
  function buttons(props) {
    return renderToStaticMarkup(React.createElement(AdminPagination, { label: "test", onPageChange() {}, ...props })).match(/<button[^>]*>/g);
  }
  assert.ok(buttons({ page: 0, totalPages: 3 })[0].includes(' disabled=""' ));
  assert.ok(!buttons({ page: 0, totalPages: 3 })[1].includes(' disabled=""' ));
  assert.ok(buttons({ page: 2, totalPages: 3 })[1].includes(' disabled=""' ));
  assert.ok(buttons({ page: 0, totalPages: 0 }).every((button) => button.includes(' disabled=""' )));
  assert.ok(buttons({ page: 1, hasNext: true, disabled: true }).every((button) => button.includes(' disabled=""' )));

  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  const docs = all.map((item) => ({ ...item, title: `Document ${item.id}`, content: "Test", active: false, reviewStatus: "DRAFT", sourceUrl: "https://example.test" }));
  client.setQueryData(["admin-ai-documents"], docs);
  client.setQueryData(["admin-audit", "USER", 0, 10], { content: [...auditLogs.slice(0, 10), { id: "unrelated", targetType: "NOTIFICATION" }], totalPages: 3 });
  const render = (component, props) => renderToStaticMarkup(React.createElement(QueryClientProvider, { client }, React.createElement(component, props)));
  const { AdminUsersPage } = await server.ssrLoadModule("/src/features/admin/pages/AdminUsersPage.tsx");
  const userPage = { content: all.slice(0, 10).map((item, index) => ({ ...item,
    fullName: `Thành viên ${index}`, email: `member${index}@example.test`,
    role: index === 0 ? "ROLE_ADMIN" : "ROLE_USER", active: index !== 1,
  })), totalElements: 23, totalPages: 3, number: 0, size: 10 };
  client.setQueryData(["admin-users", "", 0, 10], userPage);
  const usersHtml = render(AdminUsersPage);
  assert.equal((usersHtml.match(/<select /g) || []).length, 10);
  assert.ok(usersHtml.includes("member9@example.test"));
  assert.ok(!usersHtml.includes("member10@example.test"));
  assert.ok(usersHtml.includes("Đang hoạt động"));
  assert.ok(usersHtml.includes("Đã khóa"));
  assert.ok(usersHtml.includes("Mở khóa tài khoản Thành viên 1"));
  assert.ok(usersHtml.includes("Xóa tài khoản Thành viên 0"));
  client.setQueryData(["admin-users", "", 0, 10], { ...userPage, content: [], totalElements: 0, totalPages: 0 });
  assert.ok(render(AdminUsersPage).includes("Chưa có người dùng"));
  const { AdminAiDocumentsPage } = await server.ssrLoadModule("/src/features/admin/pages/AdminAiDocumentsPage.tsx");
  const documentHtml = render(AdminAiDocumentsPage);
  assert.equal((documentHtml.match(/Xem nội dung tài liệu/g) || []).length, 10);
  assert.ok(documentHtml.includes("Document 9"));
  assert.ok(!documentHtml.includes("Document 10"));
  const { AdminActivitySection } = await server.ssrLoadModule("/src/features/admin/components/AdminActivitySection.tsx");
  const auditHtml = render(AdminActivitySection, { targetType: "USER", description: "test" });
  assert.equal((auditHtml.match(/Người thực hiện/g) || []).length, 10, "Logs are no longer truncated to six, and other tabs are excluded");
  client.clear();
  console.log("Admin pagination: API page size, cursor navigation, list boundaries, deletion, buttons and rendered lists passed.");
} finally {
  await server.close();
}
