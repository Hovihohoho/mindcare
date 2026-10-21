# Cấu trúc dự án MindCare

Repository là một **monorepo**: nhiều project độc lập (5 backend service, 1 web,
1 mobile, 1 project huấn luyện ML) được đặt chung một chỗ. Mỗi project có file
build riêng (`pom.xml`, `package.json`, `requirements.txt`) và chạy riêng.

Giải thích luồng xử lý từng chức năng: [GIAI-THICH-CODE.md](GIAI-THICH-CODE.md).

## Cây thư mục

```text
mindcare-backend-monorepo/
├── backend/                        # Các service phía server
│   ├── api-gateway/                # Cổng vào duy nhất (port 8079)
│   │   └── src/main/java/com/mindcare/api_gateway/
│   │       ├── ApiGatewayApplication.java
│   │       ├── VerifiedIdentityGlobalFilter.java   # Kiểm tra token, gắn X-User-Id
│   │       └── ProductionConfiguration.java
│   │
│   ├── auth-service/               # Tài khoản, JWT, thông báo (port 8081)
│   │   └── src/main/
│   │       ├── java/com/mindcare/auth_service/
│   │       │   ├── controller/     # Nhận HTTP request (7 file)
│   │       │   ├── service/        # Xử lý nghiệp vụ (9)
│   │       │   ├── repository/     # Truy vấn DB (11)
│   │       │   ├── entity/         # Ánh xạ bảng DB (12)
│   │       │   ├── dto/            # Dữ liệu vào/ra API (8)
│   │       │   ├── security/       # JwtUtil, JwtAuthenticationFilter, SecurityConfig (4)
│   │       │   ├── notification/   # WebSocket, push Expo, nhắc nhở (9)
│   │       │   ├── config/  exception/
│   │       └── resources/
│   │           ├── application.yml
│   │           └── db/migration/   # V1..V13 — Flyway tạo bảng
│   │
│   ├── emotion-service/            # Nhật ký, bài đánh giá, sức khỏe (port 8083)
│   │   └── src/main/java/com/mindcare/emotionservice/
│   │       ├── journal/            # Nhật ký cảm xúc
│   │       ├── assessment/         # PHQ-9, GAD-7, WHO-5, PSS-10
│   │       ├── risk/               # Cảnh báo nguy cơ
│   │       ├── healthmetric/       # Chỉ số sức khỏe (Health Connect)
│   │       ├── selfcare/           # Kế hoạch tự chăm sóc
│   │       ├── stressprediction/   # Gom dữ liệu để dự đoán stress
│   │       ├── privacy/  reminder/
│   │       └── shared/             # Dùng chung: lỗi, bảo mật, tiện ích
│   │       # Mỗi thư mục chức năng lại chia: controller/ dto/ entity/
│   │       #   mapper/ repository/ service/
│   │
│   ├── ai-service/                 # Chatbot RAG + chạy model ONNX (port 8084)
│   │   ├── src/main/java/com/mindcare/ai_service/
│   │   │   ├── controller/  service/  repository/  entity/  dto/
│   │   │   ├── websocket/          # Chat realtime qua /ws/ai
│   │   │   ├── config/  security/  exception/
│   │   ├── docs/                   # Tài liệu RAG, safety, model
│   │   └── evaluation/             # Bộ câu hỏi chấm điểm chatbot
│   │
│   └── sleep-service/              # Python FastAPI dự đoán giấc ngủ (port 8085)
│       ├── app.py
│       ├── test_app.py
│       └── models/sleep_forecast.joblib
│
├── frontend/
│   └── web-app/                    # React + TypeScript + Vite (port 5173)
│       └── src/
│           ├── app/                # App.tsx, router.tsx, providers
│           ├── features/           # Mỗi chức năng một thư mục
│           │   └── <tên>/          #   api/ pages/ components/ hooks/ types/ index.ts
│           ├── layouts/            # Khung trang: Public, User, Auth, Admin
│           └── shared/             # httpClient (axios), component chung, storage
│
├── mobile/
│   └── mobile-app/                 # Expo / React Native
│       └── src/
│           ├── app/                # Định tuyến theo file (Expo Router)
│           │   ├── (auth)/         #   login, register, verify-email
│           │   └── (tabs)/         #   các tab chính
│           ├── screens/            # Màn hình (kiểu tổ chức cũ)
│           ├── features/           # Màn hình + logic theo chức năng (kiểu mới)
│           ├── services/           # Gọi API (api.client.ts dùng fetch)
│           ├── components/  hooks/  theme/  types/
│
├── ai-ml/
│   └── ml-training/                # Huấn luyện model, xuất file .onnx
│       ├── src/                    # prepare_lifesnaps, train_lifesnaps, train_pmdata, ...
│       └── tests/
│
├── infrastructure/                 # Docker Compose: PostgreSQL+pgvector, pgAdmin, Mailpit
│   ├── docker-compose.yml
│   ├── seed-data.sql               # Dữ liệu demo
│   └── ai-knowledge-seed.sql
│
├── scripts/                        # run-all.ps1 / stop-all.ps1 / demo-smoke.ps1
├── docs/                           # SRS, phạm vi nghiệp vụ, quyền riêng tư, tài liệu này
├── .github/workflows/              # CI: chạy test tự động khi push
├── run-all.ps1  stop-all.ps1  demo-smoke.ps1   # Gọi sang scripts/
├── .env.example                    # Mẫu biến môi trường
└── README.md
```

Không liệt kê: `node_modules/`, `target/`, `dist/`, `.venv/`, `.env`, `.run/`
(log khi chạy) — đều là file sinh ra hoặc file bí mật, không đưa lên Git.

## Vai trò từng module

| Đường dẫn | Vai trò |
|---|---|
| `backend/api-gateway/` | Cổng vào duy nhất. Định tuyến request, CORS, xác minh token rồi gắn danh tính người dùng. |
| `backend/auth-service/` | Đăng ký, xác minh email, đăng nhập/JWT, phiên đăng nhập, thông báo, nhắc nhở, bookmark. |
| `backend/emotion-service/` | Nhật ký cảm xúc, bài đánh giá tâm lý, cảnh báo nguy cơ, chỉ số sức khỏe, kế hoạch tự chăm sóc. |
| `backend/ai-service/` | Chatbot RAG (Gemini + pgvector), quản lý tài liệu tri thức, phát hiện khủng hoảng, chạy model ONNX. |
| `backend/sleep-service/` | Service Python phục vụ model dự đoán thời lượng ngủ, được ai-service gọi. |
| `frontend/web-app/` | Web cho người dùng và quản trị viên. |
| `mobile/mobile-app/` | App di động, đồng bộ Health Connect/HealthKit, thông báo đẩy. |
| `ai-ml/ml-training/` | Chuẩn bị dữ liệu, huấn luyện, đánh giá, xuất model stress (PMData) và wellness (LifeSnaps). |
| `infrastructure/` | Database và các dịch vụ phụ trợ chạy bằng Docker. |
| `scripts/` | Khởi động / dừng toàn bộ hệ thống bằng một lệnh. |

## Chạy và kiểm tra

```powershell
.\run-all.ps1 -SeedDemo          # Chạy toàn bộ hệ thống
.\stop-all.ps1                   # Dừng

# Test backend (cần Docker đang chạy)
mvn -f backend/auth-service/pom.xml verify
mvn -f backend/emotion-service/pom.xml verify
mvn -f backend/ai-service/pom.xml verify
mvn -f backend/api-gateway/pom.xml verify

# Web
cd frontend/web-app; npm run lint; npm run typecheck; npm run build

# Mobile
cd mobile/mobile-app; npm run lint; npm run typecheck

# Python
python -B -m pytest backend/sleep-service/test_app.py
python -B -m unittest discover -s ai-ml/ml-training/tests
```
