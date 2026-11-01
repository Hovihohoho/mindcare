# Kiến trúc web MindCare

Ứng dụng React được tổ chức theo tính năng (feature). Các chức năng dành cho người
dùng gồm: xác thực, bài đánh giá, nhật ký cảm xúc, dữ liệu Health Connect, trò chuyện
với AI, mục đã lưu (bookmark), hồ sơ cá nhân, cài đặt và thông báo. Trên web, dữ liệu
Health Connect chỉ được đọc; việc cấp quyền native và đồng bộ dữ liệu vẫn do ứng dụng
Android đảm nhận.
Các chức năng quản trị gồm: quản lý người dùng, nội dung bài đánh giá, tài liệu tri
thức cho AI, thông báo và nhật ký kiểm toán (audit log).

Toàn bộ lưu lượng HTTP và WebSocket đều đi qua API Gateway được cấu hình bởi
`VITE_API_URL` (mặc định `http://localhost:8079`). Ứng dụng chỉ hỗ trợ
`ROLE_USER` và `ROLE_ADMIN`.

Các chức năng chuyên gia, tư vấn, đặt lịch và thanh toán trước đây đã bị loại bỏ và
không được tham chiếu trong mã UI hoặc API mới.
