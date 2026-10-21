# Quyền dữ liệu của người dùng MindCare

Người dùng đã đăng nhập có hai quyền với dữ liệu của mình:

- **Xuất dữ liệu**: tải về bản sao dạng JSON gồm thông tin tài khoản, dữ liệu sức khỏe tinh thần và các cuộc trò chuyện với AI.
- **Xóa vĩnh viễn**: xóa toàn bộ dữ liệu trên và tài khoản. Thao tác này **không thể khôi phục**.

## Xuất dữ liệu

Mỗi service xuất phần dữ liệu mình quản lý:

| Endpoint | Service | Dữ liệu |
|---|---|---|
| `GET /api/auth/me/data-export` | auth-service | Tài khoản, phiên đăng nhập, thông báo, bookmark |
| `GET /api/v1/privacy/export` | emotion-service | Nhật ký, kết quả bài đánh giá, cảnh báo nguy cơ, chỉ số sức khỏe, dự đoán stress, đồng ý chia sẻ dữ liệu sức khỏe, kế hoạch tự chăm sóc |
| `GET /api/ai/privacy/export` | ai-service | Các cuộc trò chuyện với AI |

Bản xuất cố ý **không chứa** mật khẩu đã băm, mã đặt lại mật khẩu, mã xác minh email, prompt ẩn của AI
và thông tin nội bộ của bộ phát hiện khủng hoảng.

## Xóa tài khoản vĩnh viễn

Người dùng chỉ cần gọi một endpoint. auth-service tự điều phối việc xóa ở các service khác.

1. Người dùng nhập lại mật khẩu (`POST /api/auth/me/verify-password`), rồi gọi `DELETE /api/auth/me/permanent`.
2. auth-service ([AccountDeletionService.request](../backend/auth-service/src/main/java/com/mindcare/auth_service/service/AccountDeletionService.java#L33)) làm ngay:
   - tạo một dòng trong bảng `auth_schema.account_deletion_jobs` (công việc xóa đang chờ);
   - khóa tài khoản và thu hồi mọi phiên đăng nhập, nên người dùng bị đăng xuất ngay;
   - tắt nhắc nhở và thông báo đẩy.
3. Một tiến trình chạy nền ([retryPending](../backend/auth-service/src/main/java/com/mindcare/auth_service/service/AccountDeletionService.java#L48), khoảng 30 giây một lần) lấy các job đến hạn và xử lý theo thứ tự:
   1. Gọi emotion-service `DELETE /api/v1/privacy/data` để xóa nhật ký, bài đánh giá, chỉ số sức khỏe...; xong thì đánh dấu `emotion_deleted = TRUE`.
   2. Gọi ai-service `DELETE /api/ai/internal/privacy/{userId}` để xóa các cuộc trò chuyện; xong thì đánh dấu `ai_deleted = TRUE`.
   3. Xóa file ảnh đại diện lưu trên máy chủ.
   4. Xóa tài khoản trong auth-service. Phiên đăng nhập, token, thông báo, bookmark và chính job xóa cũng bị xóa theo (ràng buộc `ON DELETE CASCADE`).

Các lời gọi giữa service dùng header `X-Internal-Secret`. Endpoint có chữ `internal` bị Gateway chặn, người ngoài không gọi được.

### Khi một bước bị lỗi

- Nếu emotion-service hoặc ai-service đang tắt, job **không bị mất**. Lần sau sẽ thử lại, khoảng chờ tăng dần (30 giây × số lần thử, tối đa 1 giờ).
- Bước nào xong đã được đánh dấu (`emotion_deleted`, `ai_deleted`) thì lần thử lại sẽ bỏ qua, không làm lại.
- Các endpoint xóa của emotion-service và ai-service gọi nhiều lần vẫn cho cùng kết quả (idempotent), nên thử lại luôn an toàn.
- Tài khoản auth được xóa **sau cùng**, để job vẫn còn thông tin người dùng mà thử lại các bước trước.
- Cột `lease_until` (giữ chỗ 2 phút) bảo đảm hai tiến trình không xử lý cùng một job một lúc.

## Danh sách endpoint

| Endpoint | Mục đích |
|---|---|
| `GET /api/auth/me/data-export` | Xuất dữ liệu tài khoản |
| `POST /api/auth/me/verify-password` | Xác nhận mật khẩu trước khi xóa |
| `DELETE /api/auth/me/permanent` | Yêu cầu xóa tài khoản vĩnh viễn |
| `GET /api/v1/privacy/export` | Xuất dữ liệu emotion-service |
| `DELETE /api/v1/privacy/data` | Xóa dữ liệu emotion-service |
| `GET /api/ai/privacy/export` | Xuất dữ liệu ai-service |
| `DELETE /api/ai/privacy/data` | Người dùng tự xóa dữ liệu ai-service |
| `DELETE /api/ai/internal/privacy/{userId}` | Nội bộ: auth-service gọi khi xóa tài khoản |
