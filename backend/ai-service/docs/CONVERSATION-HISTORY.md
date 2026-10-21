# Lịch sử hội thoại AI

## Quyền sở hữu và vòng đời

- Mỗi hội thoại thuộc về đúng một `userId` đã xác thực, nhận từ gateway tin cậy.
- Các truy vấn liệt kê, xem chi tiết, đổi tên và xóa luôn bao gồm cả ID hội thoại và ID người dùng. Hội thoại của người khác sẽ được trả về như không tồn tại (not found).
- Xóa một hội thoại sẽ xóa vĩnh viễn các tin nhắn của nó thông qua cơ chế cascade của khóa ngoại trong cơ sở dữ liệu.
- Các hội thoại không hoạt động trong 365 ngày sẽ bị xóa vĩnh viễn bởi một job lưu giữ (retention) chạy hằng ngày. Khi triển khai có thể thay đổi giá trị này bằng `AI_CONVERSATION_RETENTION_DAYS`, nhưng giá trị phải tối thiểu là một ngày.
- MindCare không cung cấp lịch sử hội thoại cho quản trị viên thông qua API này.

## Hành vi chat

- Request không có `conversationId` sẽ tạo một hội thoại mới với tiêu đề mặc định lấy từ tin nhắn đầu tiên của người dùng.
- Request có `conversationId` sẽ nạp sáu tin nhắn đã lưu gần nhất làm ngữ cảnh. Lịch sử do client gửi lên không được tin cậy đối với một hội thoại đã tồn tại.
- Cả tin nhắn của người dùng và của trợ lý đều được lưu. Bản ghi của trợ lý bao gồm các nguồn được hiển thị và mức độ an toàn công khai, nhưng không bao gồm prompt ẩn, cụm từ mà bộ phát hiện bắt được hay điểm số nội bộ.
- Chat qua REST và WebSocket dùng chung một dịch vụ lưu trữ (persistence service).

## API

- `POST /api/ai/chat`
- `GET /api/ai/chat/conversations`
- `GET /api/ai/chat/conversations/{id}`
- `PATCH /api/ai/chat/conversations/{id}`
- `DELETE /api/ai/chat/conversations/{id}`

Client phải giải thích cho người dùng rằng nội dung hội thoại được lưu trữ, cung cấp chức năng xóa, và tránh hứa hẹn rằng nội dung đã xóa có thể khôi phục.

## Thử lại, hạn mức và xuất dữ liệu cá nhân

REST chấp nhận một `requestId` dạng UUID tùy chọn; WebSocket bắt buộc `requestId`
UUID vốn có của nó. Khi thử lại, hãy dùng lại cùng ID và payload, kể cả khi chuyển
dự phòng từ WebSocket sang REST. Các request đã hoàn tất sẽ phát lại câu trả lời đã lưu mà không
gọi lại nhà cung cấp hay tính thêm hạn mức. Dùng lại một ID cho nội dung khác sẽ trả về HTTP 409.
ID có phạm vi theo người dùng đã xác thực. Các request REST kiểu cũ không có ID vẫn hoạt động
nhưng không thể chống trùng lặp giữa các lần thử lại.

Mỗi người dùng chỉ được có một phiên chat đang hoạt động trên tất cả các instance của dịch vụ, nhờ
khóa tư vấn giao dịch (transaction advisory lock) của PostgreSQL. Các request đồng thời trả về 429; hãy thử lại với cùng ID
sau khi request đầu tiên kết thúc. Một cửa sổ cố định một phút cho phép mặc định 12 request mới
hoàn tất (`AI_CHAT_REQUESTS_PER_MINUTE`). Có thể xảy ra các đợt tăng đột biến ngắn tại ranh giới
cửa sổ. Bộ đếm hạn mức độc lập với việc xóa hội thoại và được xóa
mỗi giờ khi cũ hơn một ngày. Chúng không chứa nội dung câu hỏi hay câu trả lời.
Xử lý WebSocket dùng một executor có giới hạn (4–8 worker, hàng đợi 32 tác vụ).

V7 lưu các câu trả lời được cache trong `ai_chat_requests` trong cùng giao dịch với
hội thoại. Các bản ghi này bị xóa cùng hội thoại thông qua cascade của khóa ngoại,
kể cả khi xóa vì quyền riêng tư và khi hết hạn lưu giữ. Một khóa sẽ không còn chống trùng lặp
sau khi hội thoại của nó bị xóa. Câu trả lời không được cache trong map cục bộ của tiến trình.

`GET /api/ai/privacy/export` và `DELETE /api/ai/privacy/data` yêu cầu xác thực
và thao tác trên dữ liệu của chính người gọi. Chức năng xuất đọc toàn bộ hội thoại theo lô 50 trong
một giao dịch repeatable-read, giữ nguyên cấu trúc JSON bao ngoài (envelope) hiện có mà không
giới hạn 50 hội thoại. JSON cuối cùng vẫn được ghép trong bộ nhớ; các bản xuất lớn
về sau nên chuyển sang job streaming/tải xuống.

WebSocket trả về một `AI_RESPONSE` hoàn chỉnh sau khi kiểm tra trích dẫn. Nó không
stream từng token. Client chờ tối đa 120 giây cho chat; Gemini mặc định timeout kết nối 3 giây
và timeout đọc 15 giây cho mỗi lần thử. Mô hình dự phòng đã cấu hình và
việc sửa trích dẫn có thể cần nhiều lần thử. Khi socket gặp backpressure/lỗi, request ID vẫn được giữ lại;
cả hai phương thức truyền tải đều áp dụng cùng một bước kiểm tra đầu vào.
