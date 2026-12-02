# MindCare AI Service

Độ tin cậy và quyền riêng tư của chat: [quy ước hội thoại](docs/CONVERSATION-HISTORY.md).
Đánh giá RAG tiếng Việt: [bộ dữ liệu, trình chạy và cổng phát hành](evaluation/README.md).
V7 bổ sung cơ chế chống trùng lặp chat theo giao dịch (transaction) và bộ đếm hạn mức (quota) theo từng người dùng; cần triển khai
migration của backend trước khi web client bắt đầu gửi retry ID. Các bổ sung chat này không thay đổi
mô hình giấc ngủ hay quy ước suy luận (inference) giấc ngủ nào.

## Dự đoán giấc ngủ

`POST /api/ai/sleep/predict` nhận các số đo hằng ngày từ thiết bị đeo (wearable) của người dùng đã xác thực
và trả về thời lượng ngủ của ngày hôm sau. Xem [hướng dẫn cài đặt và ví dụ request](../sleep-service/README.md).
Yêu cầu có dịch vụ suy luận Python nội bộ và artifact đã huấn luyện từ Kaggle.

## Cấu hình Gemini

Đặt `GEMINI_API_KEY` trước khi khởi động dịch vụ. Các mô hình mặc định là:

- Embedding (vector hóa văn bản): `gemini-embedding-2`, 768 chiều.
- Chat: `gemini-3.1-flash-lite` (có thể cấu hình, kèm một mô hình dự phòng tùy chọn).

```powershell
cd ..\auth-service
$env:GEMINI_API_KEY='your-google-ai-studio-key'
.\mvnw.cmd -f ..\ai-service\pom.xml spring-boot:run
```

## Các endpoint RAG

- `POST /api/ai/documents`: lưu một tài liệu và tạo embedding cho nó (`ROLE_ADMIN`).
- `POST /api/ai/documents/{id}/reindex`: tạo lại embedding của một tài liệu (`ROLE_ADMIN`).
- `POST /api/ai/documents/reindex-all`: tạo lại toàn bộ embedding đang hoạt động (`ROLE_ADMIN`).
- `POST /api/ai/chat`: tìm kiếm tương đồng kèm câu trả lời Gemini có căn cứ (grounded) (người dùng đã xác thực).

Tài liệu được truy xuất theo các chunk (đoạn văn bản) cắt theo ranh giới câu, dùng tìm kiếm lai vector/toàn văn (full-text) và Reciprocal Rank
Fusion. Việc quản trị nguồn tài liệu và cổng đánh giá production được mô tả trong `docs/RAG-ARCHITECTURE.md`.

Dịch vụ chỉ tin tưởng `X-User-Id` và `X-User-Role` khi được truy cập thông qua
API Gateway. Không công khai cổng `8084` ra bên ngoài; Gateway loại bỏ các
header danh tính do client gửi và thay bằng các claim JWT đã được xác minh.

Mô hình PMData được huấn luyện offline riêng biệt được mô tả trong
`docs/STRESS-MODEL.md`.

Ba mô hình dự báo offline từ dữ liệu wearable LifeSnaps cho ngày hôm sau được mô tả trong
`docs/WELLNESS-MODEL.md`. Bật chúng bằng `WELLNESS_MODEL_ENABLED=true`; script khởi chạy
của repository `scripts/run-all.ps1` sẽ xác định và kiểm tra toàn bộ đường dẫn ONNX và metadata.

Ví dụ body của request chat:

```json
{ "question": "Tôi nên làm gì khi đang hoảng loạn?", "topK": 5 }
```
