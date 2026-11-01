# MindCare mobile

Ứng dụng Expo/React Native chính thức (production) nằm trong [`mobile-app/`](mobile-app/).
Mã nguồn, tài nguyên native, các file khai báo dependency, thay đổi cục bộ và các file
bị ignore của ứng dụng đều được giữ nguyên trong quá trình di chuyển thư mục.

Từ thư mục gốc của repository:

```powershell
cd mobile/mobile-app
npm run typecheck
npm run lint
node scripts/notification-check.cjs
```

Xem [cấu trúc dự án](../docs/PROJECT-STRUCTURE.md).
