# Quyền riêng tư và Quản lý dữ liệu người dùng (Privacy & Data Rights)

Tài liệu này trình bày các cơ chế bảo vệ quyền riêng tư theo tiêu chuẩn GDPR / HIPAA định hướng cho đồ án tốt nghiệp MindCare.

## 1. Nguyên tắc Privacy-First
- **Tối thiểu hóa dữ liệu (Data Minimization)**: Chỉ thu thập các dữ liệu cần thiết phục vụ theo dõi cảm xúc và sàng lọc sức khỏe tinh thần.
- **Minh bạch (Transparency)**: Người dùng có thể xem lại toàn bộ lịch sử ghi nhận cảm xúc, kết quả trắc nghiệm và các hội thoại AI bất cứ lúc nào.
- **Đồng thuận có hiểu biết (Informed Consent)**: Trước khi kích hoạt tính năng trò chuyện AI hoặc đồng bộ dữ liệu sức khỏe, người dùng phải chủ động đồng ý với chính sách xử lý dữ liệu.

## 2. Quyền xuất dữ liệu (Right to Data Portability)
- Người dùng có thể nhấn nút **"Tải dữ liệu của tôi"** trong trang Hồ sơ cá nhân (`/profile`).
- Hệ thống tổng hợp dữ liệu dưới dạng tệp `JSON` bao gồm:
  - Thông tin tài khoản và hồ sơ (Auth Service).
  - Lịch sử nhật ký cảm xúc và kết quả các bài trắc nghiệm (Emotion Service).
  - Lịch sử các cuộc hội thoại và câu hỏi với trợ lý AI (AI Service).

## 3. Quyền được lãng quên (Right to be Forgotten - Permanent Erasure)
- Người dùng có quyền yêu cầu xóa vĩnh viễn toàn bộ dữ liệu tài khoản trong mục **"Xóa tài khoản vĩnh viễn"**.
- Quy trình xóa yêu cầu xác thực mật khẩu hiện tại nhằm ngăn chặn các hành vi phá hoại hoặc sơ suất.
- Khi được xác nhận, hệ thống:
  1. Hủy toàn bộ token và phiên đăng nhập đang hoạt động.
  2. Khóa tài khoản ngay lập tức.
  3. Kích hoạt tiến trình dọn dẹp phân tán (idempotent asynchronous deletion) để xóa sạch dữ liệu người dùng trên cả 3 dịch vụ cơ sở dữ liệu (`auth_schema`, `emotion_schema`, `ai_schema`).
