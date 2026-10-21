# Ứng dụng web MindCare

Ứng dụng React 19 + Vite + TypeScript + Tailwind CSS dành cho người dùng và quản trị
viên MindCare. Mã nguồn được tổ chức theo tính năng (feature) và tuân thủ ranh giới
import qua các barrel file công khai (public barrel).

## Chạy trên máy cục bộ

```bash
cp .env.example .env
npm install
npm run dev
```

URL gateway mặc định là `http://localhost:8079`.

## Kiểm tra chất lượng

```bash
npm run lint
npm run typecheck
npm run build
```

## Các route chính

- Người dùng: `/`, `/assessments`, `/emotion`, `/ai-chat`, `/profile`
- Quản trị: `/admin`, `/admin/users`, `/admin/content`, `/admin/ai-documents`

Xem [ARCHITECTURE.md](ARCHITECTURE.md) để biết ranh giới giữa các tính năng và ghi chú về API.
