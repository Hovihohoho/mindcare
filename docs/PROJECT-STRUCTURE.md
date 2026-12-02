# Cấu trúc dự án MindCare (Project Structure)

Tài liệu này mô tả chi tiết cây thư mục và vai trò của từng thành phần trong nền tảng MindCare.

## 1. Tổng quan thư mục gốc

```
mindcare/
├── ai-ml/                  # Huấn luyện mô hình học máy (ML training)
├── backend/                # Các dịch vụ backend (Spring Boot & Python)
│   ├── ai-service/         # Dịch vụ AI, RAG và inference mô hình ONNX
│   ├── api-gateway/        # API Gateway định tuyến và CORS
│   ├── auth-service/       # Xác thực, JWT, thông báo, bookmark, reminder
│   ├── emotion-service/    # Nhật ký cảm xúc, đánh giá tâm lý, dữ liệu sức khỏe
│   └── sleep-service/      # Service nội bộ dự đoán giấc ngủ (FastAPI)
├── frontend/               # Ứng dụng web
│   └── web-app/            # Giao diện người dùng & quản trị (React 19 + TypeScript + Vite)
├── mobile/                 # Ứng dụng di động
│   └── mobile-app/         # Ứng dụng React Native / Expo với Health Connect
├── infrastructure/         # Cấu hình Docker Compose (PostgreSQL, pgAdmin, Mailpit)
├── docs/                   # Tài liệu thiết kế và kiến trúc
└── scripts/                # Scripts khởi chạy và kiểm tra (PowerShell)
```

## 2. Chi tiết từng phân hệ

### 2.1. Backend Microservices (`/backend`)
- **`api-gateway` (Port 8079)**: Spring Cloud Gateway đóng vai trò Reverse Proxy duy nhất. Xác thực JWT, strip/forward headers danh tính người dùng (`X-User-Id`, `X-User-Role`, `X-User-Email`) tới các service nội bộ, hỗ trợ WebSocket proxy cho Chat AI (`/ws/ai/**`) và Thông báo (`/ws/notifications/**`).
- **`auth-service` (Port 8081)**: Quản lý vòng đời tài khoản (đăng ký, xác minh email qua Mailpit/SMTP, đăng nhập cấp JWT access/refresh token, quản lý phiên đăng nhập, thông báo thời gian thực, lưu bookmark, nhắc nhở định kỳ).
- **`emotion-service` (Port 8083)**: Quản lý dữ liệu sức khỏe tinh thần: Nhật ký cảm xúc theo ngày, tính toán xu hướng cảm xúc (trend), bộ câu hỏi và kết quả trắc nghiệm tâm lý (PHQ-9, GAD-7), nhận diện cảnh báo rủi ro (Risk Alert) và kế hoạch chăm sóc.
- **`ai-service` (Port 8084)**: Tích hợp RAG (Retrieval-Augmented Generation) dựa trên Gemini API và pgvector, kiểm duyệt an toàn khủng hoảng (Crisis Safety Guardrails), suy luận mô hình phân loại căng thẳng (PMData Stress Classifier v3 ONNX).

### 2.2. Frontend Web App (`/frontend/web-app`)
- Công nghệ: React 19, TypeScript, Vite, Tailwind CSS, TanStack React Query.
- Kiến trúc hướng tính năng (Feature-driven architecture):
  - `features/auth`: Đăng ký, đăng nhập, quên/đổi mật khẩu, xác thực email.
  - `features/emotion`: Nhật ký cảm xúc, bộ chọn cảm xúc, biểu đồ xu hướng.
  - `features/assessment`: Thư viện trắc nghiệm tâm lý, giao diện làm bài tập trung (Focus Mode), xem kết quả và cảnh báo nguy cơ.
  - `features/ai-chat`: Trợ lý AI hỏi đáp có trích dẫn nguồn (RAG), điều khoản đồng ý (consent), thẻ an toàn khẩn cấp.
  - `features/health`: Trực quan hóa dữ liệu sức khỏe đồng bộ.
  - `features/progress`: Tổng hợp tiến triển 7 ngày, biểu đồ tuần, ước lượng căng thẳng AI.
  - `features/admin`: Quản trị người dùng, duyệt tài liệu tri thức AI, xuất bản bài trắc nghiệm, nhật ký thao tác (Audit log).

### 2.3. Mobile App (`/mobile/mobile-app`)
- Công nghệ: Expo, React Native, TypeScript.
- Tích hợp Android Health Connect để đồng bộ chỉ số bước chân, giấc ngủ, nhịp tim và phiên vận động.

## 3. Cách kiểm tra từng module

```powershell
# 1. Kiểm tra Frontend
cd frontend/web-app
npm run typecheck
npm run lint
npm run build

# 2. Kiểm tra Backend (mỗi service)
cd backend/auth-service
mvn test

cd ../emotion-service
mvn test

cd ../ai-service
mvn test
```
