export const ADMIN_PAGE_SIZE = 10;

export function paginateItems<T>(items: T[], requestedPage: number) {
  const totalPages = Math.ceil(items.length / ADMIN_PAGE_SIZE);
  const page = Math.max(0, Math.min(requestedPage, totalPages - 1));
  return {
    page,
    totalPages,
    items: items.slice(page * ADMIN_PAGE_SIZE, (page + 1) * ADMIN_PAGE_SIZE),
  };
}
