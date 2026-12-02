# Giải thích luồng xử lý mã nguồn (Code Flow Walkthrough)

Tài liệu này giải thích các luồng xử lý chính trong hệ thống MindCare phục vụ báo cáo và bảo vệ đồ án tốt nghiệp.

## 1. Luồng Xác thực và Phân quyền (Authentication & Authorization Flow)

```
[Client] ---> (POST /api/auth/login) ---> [API Gateway] ---> [Auth Service]
                                                                    |
                                                     Xác thực & sinh JWT Access/Refresh
                                                                    |
[Client] <--- (Trả JWT Token trong ApiResponse) <-------------------+
```

- Khi gửi request có xác thực: Client đính kèm `Authorization: Bearer <accessToken>`.
- **API Gateway** tiếp nhận, kiểm tra tính hợp lệ và thời hạn của JWT bằng secret key chung.
- Gateway giải mã Claims và gắn thêm các header nội bộ trước khi chuyển tiếp (downstream):
  - `X-User-Id`: UUID của người dùng.
  - `X-User-Role`: `ROLE_USER` hoặc `ROLE_ADMIN`.
  - `X-User-Email`: Email người dùng.
- Các microservice nội bộ (`emotion-service`, `ai-service`) tin cậy các header này sau khi xác minh gateway signature/internal secret, tạo ra đối tượng `AuthenticatedUser` trong Spring Security Context.

## 2. Luồng Hỏi đáp Trợ lý AI có căn cứ (RAG Flow)

```
[User Message] 
       │
       ▼
[Crisis Risk Detector] ──── Nguy cơ cao ───► [Sinh câu trả lời an toàn & hotline cấp cứu]
       │ (An toàn / Khủng hoảng nhẹ)
       ▼
[Embedding Service] (Gemini Embedding API)
       │
       ▼
[pgvector Search] (Vector Similarity + Cosine Threshold >= 0.35)
       │
       ▼
[Prompt Assembler] (Ghép System Prompt + Top-K Chunks + Lịch sử hội thoại)
       │
       ▼
[Gemini Chat Model] ───► Trả lời kèm trích dẫn `[Nguồn X]` ───► [Lưu hội thoại & Trả Client]
```

1. **Safety First**: Mọi tin nhắn trước tiên đi qua bộ phát hiện rủi ro `CrisisRiskDetector`. Nếu phát hiện tín hiệu tự hại hoặc khủng hoảng nghiêm trọng, hệ thống ưu tiên phản hồi an toàn, hướng dẫn liên hệ đường dây nóng và các cơ sở y tế gần nhất.
2. **Hybrid Retrieval**: Với câu hỏi thông thường, hệ thống nhúng (embed) câu hỏi sang vector 768 chiều và tìm kiếm trong cơ sở dữ liệu `knowledge_chunks` (chỉ lấy tài liệu có trạng thái `APPROVED` và đường dẫn HTTPS đã được kiểm duyệt).
3. **Citations**: Prompt yêu cầu mô hình chỉ trả lời dựa trên context được cung cấp và trích dẫn rõ nguồn, không bịa đặt thông tin y tế.

## 3. Luồng Dự báo Căng thẳng (Stress Prediction Flow)

1. Client gọi `GET /api/v1/health-metrics/stress-features` từ `emotion-service`.
2. `StressFeatureService` tổng hợp các chỉ số sức khỏe trong 28 ngày (bước chân, biến thiên nhịp tim, thời gian ngủ, năng lượng) thành 25 feature đầu vào chuẩn hóa.
3. Client gửi 25 feature sang `POST /api/ai/stress-predictions` của `ai-service`.
4. `ai-service` chạy mô hình **ONNX Random Forest v3** (huấn luyện từ tập dữ liệu PMData) để trả về `stressScore` (thang 1–5), mức độ tương đối (`BELOW_NORMAL`, `NORMAL`, `ABOVE_NORMAL`) và độ tin cậy (`confidence`).
5. Client lưu kết quả vào `emotion-service` (`POST /api/v1/health-metrics/stress-predictions`) để hiển thị biểu đồ tiến triển trên trang Progress.

## 4. Luồng Xóa dữ liệu và Quyền riêng tư (Privacy & Erasure Flow)

- Người dùng xác nhận mật khẩu để yêu cầu xóa vĩnh viễn tài khoản.
- `auth-service` khóa tài khoản ngay lập tức và tạo một `AccountDeletionJob`.
- Tiến trình xóa thực hiện lần lượt và có tính lũy kế (idempotent):
  1. Xóa dữ liệu AI và lịch sử hội thoại trong `ai-service`.
  2. Xóa nhật ký cảm xúc, kết quả trắc nghiệm và chỉ số sức khỏe trong `emotion-service`.
  3. Xóa các phiên đăng nhập, thiết bị và tài khoản người dùng trong `auth-service`.
