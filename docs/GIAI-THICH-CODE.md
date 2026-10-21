# Giải thích code MindCare

Tài liệu này giúp bạn **hiểu, trình bày và tự sửa** code của MindCare. Cách đọc:

1. Đọc **Phần 1** trước. Phần này giải thích các khái niệm nền, nếu bỏ qua sẽ khó hiểu các phần sau.
2. Các phần sau đi theo từng chức năng. Mỗi phần có: sơ đồ đường đi, **code thật** trích từ dự án, giải thích từng dòng.
3. Link dạng [TênFile.java:30](#) bấm vào sẽ mở đúng file, đúng dòng trong VS Code.
4. Vừa đọc vừa mở web (http://localhost:5173) bấm thử, và mở F12 → tab **Network** để nhìn request thật.

Cây thư mục xem ở [PROJECT-STRUCTURE.md](PROJECT-STRUCTURE.md).

## Mục lục

- [Phần 1. Kiến thức nền](#phần-1-kiến-thức-nền)
- [Phần 2. Bức tranh tổng thể](#phần-2-bức-tranh-tổng-thể)
- [Phần 3. Cách tổ chức thư mục và lý do](#phần-3-cách-tổ-chức-thư-mục-và-lý-do)
- [Phần 4. Luồng Đăng ký – Xác minh – Đăng nhập](#phần-4-luồng-đăng-ký--xác-minh--đăng-nhập)
- [Phần 5. Luồng một request đi qua Gateway](#phần-5-luồng-một-request-đi-qua-gateway)
- [Phần 6. Luồng Ghi nhật ký cảm xúc](#phần-6-luồng-ghi-nhật-ký-cảm-xúc)
- [Phần 7. Luồng Làm bài đánh giá và Cảnh báo nguy cơ](#phần-7-luồng-làm-bài-đánh-giá-và-cảnh-báo-nguy-cơ)
- [Phần 8. Luồng Chat với AI (RAG)](#phần-8-luồng-chat-với-ai-rag)
- [Phần 9. Dự đoán bằng Machine Learning](#phần-9-dự-đoán-bằng-machine-learning)
- [Phần 10. Thực hành sửa code](#phần-10-thực-hành-sửa-code)
- [Phần 11. Câu hỏi thầy hay hỏi](#phần-11-câu-hỏi-thầy-hay-hỏi)
- [Phần 12. Hạn chế của hệ thống](#phần-12-hạn-chế-của-hệ-thống)
- [Phần 13. Từ điển thuật ngữ](#phần-13-từ-điển-thuật-ngữ)

---

## Phần 1. Kiến thức nền

### 1.1. Ví dụ nhà hàng — nhớ cái này là nhớ cả hệ thống

| Nhà hàng | MindCare | Vai trò |
|---|---|---|
| Khách hàng | Web app, Mobile app | Người gửi yêu cầu |
| Lễ tân kiêm bảo vệ ở cửa | **API Gateway** | Kiểm tra thẻ ra vào, chỉ đường tới đúng bếp |
| Quầy làm thẻ thành viên | **auth-service** | Đăng ký, đăng nhập, cấp thẻ (JWT) |
| Bếp chính | **emotion-service** | Nhật ký, bài đánh giá, cảnh báo |
| Bếp đặc biệt | **ai-service** | Chatbot, dự đoán bằng AI |
| Kho nguyên liệu | **PostgreSQL** (database) | Lưu trữ dữ liệu |
| Thẻ thành viên | **JWT token** | Chứng minh "tôi đã đăng nhập" |
| Phiếu gọi món | **Request** | Yêu cầu gửi lên server |
| Món ăn mang ra | **Response** | Kết quả server trả về |

Khách không được tự vào bếp. Mọi yêu cầu đều qua lễ tân, lễ tân kiểm tra thẻ rồi mới
chuyển vào bếp. Đó chính là kiến trúc của MindCare.

### 1.2. Frontend và Backend

- **Frontend**: phần người dùng nhìn thấy và bấm vào (giao diện). Ở đây là `frontend/web-app` (React) và `mobile/mobile-app` (Expo).
- **Backend**: phần chạy trên server, xử lý logic và lưu dữ liệu. Ở đây là các thư mục trong `backend/`.

Frontend **không** tự lưu dữ liệu. Muốn lưu nhật ký, nó phải gửi yêu cầu cho backend.

### 1.3. API, HTTP, JSON

**API** là "thực đơn" backend công bố: gửi gì tới địa chỉ nào thì nhận lại gì.
Mỗi món trong thực đơn gọi là một **endpoint**, ví dụ `POST /api/v1/emotion-journals`.

Các frontend và backend nói chuyện bằng **HTTP**. Mỗi request có:

| Thành phần | Ví dụ | Ý nghĩa |
|---|---|---|
| Method (động từ) | `GET` lấy, `POST` tạo mới, `PUT/PATCH` sửa, `DELETE` xóa | Muốn làm gì |
| URL (địa chỉ) | `/api/v1/emotion-journals` | Làm với cái gì |
| Header | `Authorization: Bearer eyJhbGci...` | Thông tin kèm theo, ví dụ thẻ đăng nhập |
| Body | `{"emotionType":"HAPPY","content":"Hôm nay vui"}` | Dữ liệu gửi lên |

Dữ liệu viết theo định dạng **JSON**: các cặp `"tên": giá trị` trong ngoặc nhọn.

Server trả về một **mã trạng thái (status code)**:

| Mã | Nghĩa | Gặp trong MindCare khi |
|---|---|---|
| 200 OK | Thành công | Lấy danh sách nhật ký |
| 201 Created | Tạo mới thành công | Lưu nhật ký |
| 400 Bad Request | Dữ liệu gửi lên sai | Mức năng lượng = 9 (chỉ cho 1–5) |
| 401 Unauthorized | Chưa đăng nhập / token hết hạn | Token quá 24 giờ |
| 403 Forbidden | Đăng nhập rồi nhưng không có quyền | User thường vào trang admin |
| 404 Not Found | Không tìm thấy | Mở nhật ký của người khác |
| 409 Conflict | Xung đột | Đăng ký email đã tồn tại, nộp bài sai phiên bản |
| 429 Too Many Requests | Gửi quá nhiều | Chat quá 12 câu/phút |
| 500 | Lỗi server | Bug trong code |

**Tự xem**: mở F12 → Network → bấm "Lưu nhật ký" → bấm vào request `emotion-journals`, sẽ thấy đủ Method, URL, Header, Body, Status.

### 1.4. Database, bảng, migration

- **Database** (PostgreSQL) giống một file Excel khổng lồ. Mỗi **bảng** giống một sheet, mỗi **dòng** là một bản ghi, mỗi **cột** là một thuộc tính.
- **Schema** là nhóm bảng. Mỗi service có schema riêng: `auth_schema`, `emotion_schema`, `ai_schema`.
- **Migration (Flyway)** là các file SQL đánh số `V1__...sql`, `V2__...sql`. Khi service khởi động, Flyway chạy lần lượt các file **chưa chạy** để tạo/sửa bảng. Nhờ đó máy ai chạy cũng có database giống nhau.
  - **Quy tắc vàng**: không bao giờ sửa file migration đã chạy, chỉ thêm file số mới.

### 1.5. Spring Boot (backend Java) — các "nhãn dán" @

Trong Java Spring, các chữ bắt đầu bằng `@` gọi là **annotation**. Chúng như nhãn dán,
báo cho Spring biết class/hàm này làm gì. Chỉ cần nhớ các nhãn sau:

| Annotation | Nghĩa dễ hiểu |
|---|---|
| `@RestController` | Class này nhận request HTTP |
| `@RequestMapping("/api/...")` | Địa chỉ gốc của controller |
| `@PostMapping`, `@GetMapping` | Hàm này xử lý request POST / GET |
| `@RequestBody` | Lấy dữ liệu từ body JSON |
| `@Valid` | Kiểm tra dữ liệu theo các quy tắc trong DTO trước khi chạy hàm |
| `@NotNull`, `@Min(1)`, `@Max(5)` | Quy tắc kiểm tra: không được rỗng, nhỏ nhất 1, lớn nhất 5 |
| `@AuthenticationPrincipal` | Lấy người dùng đang đăng nhập |
| `@Service` | Class chứa logic nghiệp vụ |
| `@Transactional` | Cả hàm là một "giao dịch": lỗi giữa chừng thì hoàn tác toàn bộ |
| `@Entity`, `@Table(name=...)` | Class này tương ứng một bảng trong DB |
| `@Column(name=...)` | Field này tương ứng một cột |
| `@Id` | Khóa chính |

**Spring tự "tiêm" (Dependency Injection)**: controller cần service thì chỉ khai báo
trong constructor, Spring tự tạo và đưa vào. Bạn không phải tự `new`.

### 1.6. Các lớp trong backend

Một request đi qua các lớp theo đúng thứ tự, mỗi lớp một việc:

```text
   Request JSON
        │
        ▼
 ┌─────────────┐   DTO (Request)  — "phiếu gọi món": dữ liệu client gửi lên + quy tắc kiểm tra
 │ Controller  │   Nhận request, gọi service, trả response. KHÔNG chứa logic.
 └──────┬──────┘
        ▼
 ┌─────────────┐
 │  Service    │   Logic nghiệp vụ: kiểm tra, tính toán, quyết định.
 └──────┬──────┘
        ▼
 ┌─────────────┐
 │ Repository  │   Đọc/ghi database. Spring tự sinh SQL từ tên hàm.
 └──────┬──────┘
        ▼
 ┌─────────────┐
 │   Entity    │   Class Java ↔ một dòng trong bảng.
 └──────┬──────┘
        ▼
    Bảng DB
```

Đi ngược lên, **Mapper** chuyển Entity thành **DTO (Response)** để trả về client.

**Tại sao không trả thẳng Entity?** Entity chứa mọi cột, kể cả cột nội bộ (ví dụ
`password_hash`). DTO chỉ chứa những gì client được phép thấy.

### 1.7. React (frontend web)

| Khái niệm | Nghĩa dễ hiểu | Ví dụ |
|---|---|---|
| Component | Một hàm trả về giao diện (HTML) | `function LoginPage() { return <form>...</form> }` |
| State (`useState`) | Biến mà khi đổi giá trị thì giao diện tự vẽ lại | `const [note, setNote] = useState("")` |
| Hook | Hàm bắt đầu bằng `use...`, dùng bên trong component | `useLogin()`, `useQuery()` |
| Props | Tham số truyền vào component | `<Button disabled={!emotion}>` |

**React Query** lo việc gọi API:
- `useQuery` để **đọc** dữ liệu (tự gọi API, tự lưu cache, có `isLoading`, `data`).
- `useMutation` để **ghi** dữ liệu (gọi khi bấm nút, có `isPending`, `isError`, `onSuccess`).

**axios** là thư viện gửi HTTP request. Dự án tạo sẵn một bản dùng chung là `httpClient`.

### 1.8. Token, JWT, hash

- **Hash (băm)**: biến chuỗi thành một chuỗi khác **không thể dịch ngược**.
  `"MindCare@123"` → `"$2a$10$Xk..."`. Lúc đăng nhập, băm mật khẩu nhập vào rồi so với
  chuỗi đã lưu. Dự án dùng **BCrypt**, có thêm "muối" (salt) ngẫu nhiên nên hai người
  cùng mật khẩu vẫn ra hai chuỗi khác nhau.
- **JWT (JSON Web Token)**: chuỗi dài 3 đoạn `xxxxx.yyyyy.zzzzz`.
  - Đoạn giữa chứa thông tin: email, userId, role, sessionId, thời hạn.
  - Đoạn cuối là **chữ ký** tạo bằng khóa bí mật của server. Ai sửa đoạn giữa thì chữ ký sai ngay.
  - Thông tin trong JWT **đọc được** (dán vào jwt.io là thấy), nên không bao giờ để mật khẩu trong đó.

---

## Phần 2. Bức tranh tổng thể

```text
 Web (React) :5173 ─┐
                    ├──►  API Gateway :8079 ──┬──► auth-service    :8081 ─┐
 Mobile (Expo)  ────┘     (kiểm tra token)    ├──► emotion-service :8083 ─┼──► PostgreSQL :5433
                                              └──► ai-service      :8084 ─┘    (+ pgvector)
                                                        │
                                                        ├──► Gemini API (Google)
                                                        ├──► model .onnx (chạy ngay trong Java)
                                                        └──► sleep-service :8085 (Python)
```

Những ý cần nói được khi trình bày:

1. Client **chỉ gọi Gateway** (port 8079), không gọi thẳng service.
2. Mỗi service có **database schema riêng**, không đọc trộm bảng của nhau. Muốn lấy dữ liệu của service khác thì gọi API.
3. Các service tin nhau bằng header bí mật `X-Internal-Secret`.
4. `run-all.ps1` khởi động theo thứ tự: Docker (Postgres, pgAdmin, Mailpit) → auth → emotion → ai → gateway → web.

### Bảng định tuyến của Gateway

File: [api-gateway/application.yml:32-56](../backend/api-gateway/src/main/resources/application.yml#L32-L56)

| URL bắt đầu bằng | Gateway chuyển tới |
|---|---|
| `/api/auth/**` | auth-service |
| `/api/v1/notifications/**`, `/api/v1/bookmarks/**`, `/api/v1/reminders/**` | auth-service |
| `/api/v1/emotion-journals/**`, `/api/v1/assessments/**`, `/api/v1/risk-alerts/**`, `/api/v1/health-metrics/**`, `/api/v1/self-care-plans/**` | emotion-service |
| `/api/ai/**` và WebSocket `/ws/ai/**` | ai-service |
| WebSocket `/ws/notifications/**` | auth-service |

Ví dụ: web gửi `POST http://localhost:8079/api/v1/emotion-journals` → Gateway thấy bắt đầu
bằng `/api/v1/emotion-journals` → chuyển sang `http://localhost:8083/api/v1/emotion-journals`.

---

## Phần 3. Cách tổ chức thư mục và lý do

### 3.1. Backend: chia theo lớp hay theo chức năng?

**auth-service, ai-service — chia theo lớp:**
```text
auth_service/
├── controller/   AuthController, NotificationController, ...
├── service/      AuthService, EmailVerificationService, ...
├── repository/   UserRepository, UserSessionRepository, ...
├── entity/       User, Role, UserSession, ...
├── dto/          AuthRequest, AuthResponse, ...
└── security/     JwtUtil, JwtAuthenticationFilter, SecurityConfig
```

**emotion-service — chia theo chức năng trước, rồi mới chia lớp:**
```text
emotionservice/
├── journal/          ← mọi thứ về nhật ký
│   ├── controller/  dto/  entity/  mapper/  repository/  service/
├── assessment/       ← mọi thứ về bài đánh giá
├── risk/             ← cảnh báo nguy cơ
└── shared/           ← dùng chung: xử lý lỗi, bảo mật, tiện ích
```

**Lý do** (trả lời thầy): emotion-service có nhiều chức năng (khoảng 150 file). Nếu dồn
hết controller vào một thư mục thì rất khó tìm. Chia theo chức năng thì muốn sửa nhật ký
chỉ cần mở `journal/`. auth và ai nhỏ hơn nên chia theo lớp là đủ.

### 3.2. Web: chia theo chức năng (feature)

```text
frontend/web-app/src/
├── app/
│   ├── App.tsx          Gắn các "provider" (React Query, realtime...)
│   └── router.tsx       Bảng: URL nào → trang nào
├── features/
│   ├── auth/            Đăng nhập, đăng ký
│   │   ├── api/auth.api.ts        Hàm gọi API
│   │   ├── hooks/useLogin.ts      Logic đăng nhập
│   │   ├── pages/LoginPage.tsx    Giao diện trang
│   │   └── index.ts               "Cửa ra": chỉ export những gì nơi khác được dùng
│   ├── emotion/  assessment/  ai-chat/  admin/ ...
├── layouts/             Khung trang (header, menu, footer)
└── shared/              Dùng chung
    ├── api/httpClient.ts   axios đã cấu hình sẵn
    ├── components/         Button, Input, Card...
    └── lib/storage.ts      Lưu token vào trình duyệt
```

Trong một feature, luồng luôn là: **page** (giao diện) → **hook/useMutation** → **api** → `httpClient` → Gateway.

### 3.3. Mobile: Expo Router

- Mỗi file trong `src/app/` là một màn hình. Tên file = đường dẫn. Ví dụ `src/app/(tabs)/journal.tsx` là tab nhật ký.
- Thư mục trong ngoặc như `(tabs)`, `(auth)` là **nhóm**, không xuất hiện trong URL.
- Hầu hết file route chỉ có 1 dòng, trỏ sang màn hình thật:
  ```ts
  export { default } from '@/screens/ai-support-screen';
  ```
- Gọi API ở `src/services/` bằng `fetch`. Token lưu trong **SecureStore** (vùng bảo mật của điện thoại).

---

## Phần 4. Luồng Đăng ký – Xác minh – Đăng nhập

### 4.1. Sơ đồ

```text
[Trang Đăng ký] ─POST /api/auth/register─► Gateway ─► AuthController.register
                                                         └► AuthService.register
                                                              ├ kiểm tra mật khẩu
                                                              ├ băm BCrypt, lưu bảng users (email_verified=false)
                                                              └ gửi mã 6 số qua email
[Trang Xác minh] ─POST /api/auth/verify-email─► ... email_verified = true
[Trang Đăng nhập] ─POST /api/auth/login─► AuthService.login ─► trả về JWT
                                                              └► web lưu JWT vào localStorage
```

### 4.2. Bước 1 — Trang đăng nhập (web)

File: [LoginPage.tsx](../frontend/web-app/src/features/auth/pages/LoginPage.tsx#L11-L37)

```tsx
const schema = z.object({
  email: z.email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự"),
});
...
const login = useLogin(returnTo);
...
<form onSubmit={handleSubmit((values) => login.mutate(values))}>
```

- `schema`: quy tắc kiểm tra form ngay trên trình duyệt (dùng thư viện **zod**). Email sai định dạng hoặc mật khẩu dưới 8 ký tự thì báo lỗi luôn, không gửi lên server.
- `handleSubmit(...)`: khi bấm "Đăng nhập", kiểm tra theo `schema`; hợp lệ thì gọi `login.mutate(values)`, với `values = { email, password }`.
- `login` là kết quả của hook `useLogin`, xem bước 2.

### 4.3. Bước 2 — Hook useLogin

File: [useLogin.ts](../frontend/web-app/src/features/auth/hooks/useLogin.ts#L6-L24)

```ts
export function useLogin(returnTo?: string) {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: authApi.login,                 // (1) hàm sẽ chạy khi gọi login.mutate(...)
    onSuccess: (session) => {                  // (2) chạy khi server trả về thành công
      tokenStorage.set(session.accessToken);   // (3) lưu JWT vào localStorage
      userStorage.set(session.user);           //     lưu thông tin user
      const roleDestination =
        session.user.role === "ROLE_ADMIN" ? "/admin" : "/";   // (4) admin → /admin
      ...
      navigate(destination, { replace: true }); // (5) chuyển trang
    },
  });
}
```

### 4.4. Bước 3 — Gọi API

File: [auth.api.ts](../frontend/web-app/src/features/auth/api/auth.api.ts#L5-L8)

```ts
async login(payload: LoginPayload) {
  const { data } = await httpClient.post<ApiResponse<AuthSession>>("/api/auth/login", payload);
  return data.data;
},
```

Gửi `POST /api/auth/login` với body `{ "email": "...", "password": "..." }`.
auth-service bọc kết quả trong `{ success, message, data }`, nên phải lấy `data.data`.

`httpClient` ([httpClient.ts:5-15](../frontend/web-app/src/shared/api/httpClient.ts#L5-L15)):

```ts
export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8079",  // luôn gọi Gateway
  timeout: 12_000,                                                   // chờ tối đa 12 giây
});

httpClient.interceptors.request.use((config) => {    // chạy TRƯỚC mọi request
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;   // tự gắn thẻ đăng nhập
  return config;
});
```

**Interceptor** là "trạm kiểm soát" mà mọi request đều đi qua. Nhờ nó, các file `*.api.ts`
không phải tự gắn token.

### 4.5. Bước 4 — Gateway cho đi thẳng

Đường dẫn bắt đầu bằng `/api/auth/` → Gateway chuyển thẳng cho auth-service, không kiểm tra
token (vì người đang đăng nhập thì chưa có token). Chi tiết ở Phần 5.

### 4.6. Bước 5 — Controller

File: [AuthController.java:36-42](../backend/auth-service/src/main/java/com/mindcare/auth_service/controller/AuthController.java#L36-L42)

```java
@PostMapping("/login")
public ApiResponse<AuthResponse> login(@Valid @RequestBody AuthRequest.Login request,
                                       HttpServletRequest servletRequest) {
    return ApiResponse.success("Đăng nhập thành công",
            authService.login(request, servletRequest.getHeader("User-Agent"),
                    servletRequest.getRemoteAddr()));
}
```

- `@PostMapping("/login")` + `@RequestMapping("/api/auth")` của class → địa chỉ `POST /api/auth/login`.
- `@Valid @RequestBody AuthRequest.Login request`: đọc JSON thành object `request` và kiểm tra hợp lệ.
- Lấy thêm `User-Agent` (trình duyệt/thiết bị) và IP để ghi vào phiên đăng nhập.
- Controller **không tự xử lý**, chỉ gọi `authService.login(...)`.

### 4.7. Bước 6 — Service: logic đăng nhập

File: [AuthService.java:29-57](../backend/auth-service/src/main/java/com/mindcare/auth_service/service/AuthService.java#L29-L57)

```java
@Transactional
public AuthResponse login(AuthRequest.Login request, String userAgent, String ipAddress) {
    // (1) Tìm user theo email (đổi về chữ thường, bỏ khoảng trắng)
    User user = userRepository.findByEmail(request.getEmail().trim().toLowerCase())
            .orElseThrow(() -> new RuntimeException("Email hoặc mật khẩu không đúng"));

    // (2) Tài khoản bị khóa HOẶC sai mật khẩu → cùng một thông báo
    if (!Boolean.TRUE.equals(user.getIsActive()) ||
            !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
        throw new RuntimeException("Email hoặc mật khẩu không đúng");
    }

    // (3) Chưa xác minh email → không cho đăng nhập
    if (!Boolean.TRUE.equals(user.getEmailVerified())) {
        throw new RuntimeException("Email chưa được xác thực. Vui lòng kiểm tra hộp thư");
    }

    // (4) Tạo một phiên đăng nhập, lưu vào bảng user_sessions
    UserSession session = new UserSession();
    session.setId(java.util.UUID.randomUUID());
    session.setUser(user);
    session.setUserAgent(trim(userAgent, 500));
    session.setIpAddress(trim(ipAddress, 64));
    session.setExpiresAt(OffsetDateTime.now().plusSeconds(jwtUtil.getExpirationSeconds()));
    sessionRepository.save(session);

    // (5) Giữ tối đa 10 phiên mới nhất, các phiên cũ hơn bị thu hồi
    sessionRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
            .skip(10)
            .filter(item -> item.getRevokedAt() == null)
            .forEach(item -> { item.setRevokedAt(OffsetDateTime.now()); sessionRepository.save(item); });

    // (6) Tạo JWT và trả về
    String token = jwtUtil.generateToken(
            user.getId(), user.getEmail(), user.getRole().getName(), session.getId());
    return AuthResponse.bearer(token, jwtUtil.getExpirationSeconds(), UserSummary.from(user));
}
```

Những điểm thầy có thể hỏi:

- **(1) `findByEmail`**: hàm trong `UserRepository`. Bạn không viết SQL; Spring đọc tên hàm `findBy` + `Email` và tự sinh `SELECT * FROM users WHERE email = ?`.
- **(2) `passwordEncoder.matches(mậtKhẩuNhập, hashĐãLưu)`**: BCrypt băm mật khẩu nhập vào rồi so sánh. Server **không bao giờ biết** mật khẩu gốc.
- **(2) Sao sai email và sai mật khẩu báo giống nhau?** Nếu báo "email không tồn tại", kẻ xấu sẽ dò ra email nào đã đăng ký.
- **(4) Sao cần bảng `user_sessions`?** Để làm được "đăng xuất" và "đăng xuất khỏi thiết bị khác". JWT tự nó không thu hồi được, nhưng gắn với một phiên trong DB thì xóa phiên là token vô hiệu.

### 4.8. Bước 7 — Tạo JWT

File: [JwtUtil.java:18-32](../backend/auth-service/src/main/java/com/mindcare/auth_service/security/JwtUtil.java#L18-L32)

```java
public JwtUtil(@Value("${security.jwt.secret}") String secret,
               @Value("${security.jwt.expiration-ms}") long expirationMs) {
    this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));   // khóa bí mật để ký
    this.expirationMs = expirationMs;                                       // 86400000 ms = 24 giờ
}

public String generateToken(UUID userId, String email, String role, UUID sessionId) {
    long now = System.currentTimeMillis();
    return Jwts.builder().setSubject(email)             // chủ thể: email
            .claim("userId", userId.toString())         // các thông tin kèm theo
            .claim("role", role)
            .claim("sessionId", sessionId.toString())
            .setIssuedAt(new Date(now))                 // thời điểm tạo
            .setExpiration(new Date(now + expirationMs))// thời điểm hết hạn
            .signWith(signingKey).compact();            // ký và ghép thành chuỗi
}
```

`@Value("${security.jwt.secret}")` nghĩa là lấy giá trị từ file cấu hình
[application.yml:30-33](../backend/auth-service/src/main/resources/application.yml#L30-L33):
```yaml
security:
  jwt:
    secret: ${JWT_SECRET}         # lấy từ biến môi trường JWT_SECRET (file .env)
    expiration-ms: 86400000       # 24 giờ
```

### 4.9. Đăng ký và xác minh email (tóm tắt)

[AuthService.register](../backend/auth-service/src/main/java/com/mindcare/auth_service/service/AuthService.java#L59-L76):

```java
passwordPolicy.validate(request.getPassword());              // 8–72 ký tự, có chữ và số
String email = request.getEmail().trim().toLowerCase();
if (userRepository.existsByEmail(email)) throw ...("Email đã được sử dụng");
Role role = roleRepository.findByName("ROLE_USER")...;       // người mới luôn là USER
User user = new User();
user.setPassword(passwordEncoder.encode(request.getPassword()));  // BĂM rồi mới lưu
user.setEmailVerified(false);
userRepository.save(user);                                    // INSERT vào bảng users
emailVerificationService.sendVerification(user);              // gửi mã 6 số
```

[EmailVerificationService](../backend/auth-service/src/main/java/com/mindcare/auth_service/service/EmailVerificationService.java#L33):
tạo mã 6 số ngẫu nhiên, gửi qua email, nhưng DB chỉ lưu **mã đã băm SHA-256** và thời hạn
30 phút. Người dùng nhập mã → băm → so với DB → khớp thì `email_verified = true`.

Khi chạy local, email không gửi thật mà vào **Mailpit** (http://localhost:8025) để xem mã.

Chống dò mật khẩu: [AuthRateLimitFilter](../backend/auth-service/src/main/java/com/mindcare/auth_service/security/AuthRateLimitFilter.java#L21-L23) chỉ cho đăng nhập 10 lần / 5 phút, đăng ký 5 lần / giờ.

---

## Phần 5. Luồng một request đi qua Gateway

> **Phần quan trọng nhất.** Mọi chức năng cần đăng nhập đều đi qua luồng này.

### 5.1. Sơ đồ

```text
Web: GET /api/v1/emotion-journals
     Header: Authorization: Bearer eyJ...
            │
            ▼
┌────────────────────────── API GATEWAY ──────────────────────────┐
│ 1. URL có chữ "internal"?            → 404 (chặn)               │
│ 2. Xóa X-User-Id, X-User-Role, X-Internal-Secret client gửi lên │
│ 3. Không có token, hoặc URL là /api/auth/... → cho qua luôn     │
│ 4. Hỏi auth-service: GET /api/auth/me (kèm token)               │
│      token hỏng/hết hạn → 401                                   │
│ 5. Gắn X-User-Id = <id>, X-User-Role = ROLE_USER,               │
│        X-Internal-Secret = <bí mật>                             │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────── EMOTION-SERVICE ─────────────────────────────┐
│ 6. GatewayUserAuthenticationFilter: secret đúng không?          │
│ 7. Đọc X-User-Id → đặt vào "người dùng hiện tại"                │
│ 8. Controller lấy ra bằng @AuthenticationPrincipal              │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2. Code Gateway

File: [VerifiedIdentityGlobalFilter.java:36-115](../backend/api-gateway/src/main/java/com/mindcare/api_gateway/VerifiedIdentityGlobalFilter.java#L36-L115)

Bước 1 — Chặn endpoint nội bộ:
```java
if (... .anyMatch(segment -> segment.valueToMatch().equalsIgnoreCase("internal"))) {
    exchange.getResponse().setStatusCode(HttpStatus.NOT_FOUND);
    return exchange.getResponse().setComplete();
}
```
Các service gọi nhau qua đường dẫn có chữ `internal` (ví dụ `/api/auth/internal/notifications`).
Người ngoài gọi vào những đường dẫn này sẽ nhận 404, như thể không tồn tại.

Bước 2 — Xóa header giả mạo:
```java
headers.remove(USER_ID_HEADER);       // "X-User-Id"
headers.remove(USER_ROLE_HEADER);     // "X-User-Role"
headers.remove("X-Internal-Secret");
```
**Tại sao?** Nếu không xóa, kẻ xấu có thể tự gửi `X-User-Id: <id của người khác>` và đọc
nhật ký của họ.

Bước 3 — Các request không cần kiểm tra:
```java
if (authorization == null
        || !authorization.startsWith("Bearer ")
        || path.startsWith("/api/auth/")) {
    return chain.filter(sanitizedExchange);    // cho đi tiếp, không gắn danh tính
}
```
Không có token → không gắn `X-User-Id` → service đích tự từ chối nếu chức năng cần đăng nhập.
`/api/auth/...` để auth-service tự xử lý (vì login/register không có token).

Bước 4 và 5 — Hỏi auth-service rồi gắn danh tính:
```java
return authClient.get()
        .uri("/api/auth/me")                              // hỏi: token này là của ai?
        .header(HttpHeaders.AUTHORIZATION, authorization)
        .retrieve()
        .bodyToMono(AuthEnvelope.class)
        .timeout(java.time.Duration.ofSeconds(5))         // chờ tối đa 5 giây
        .onErrorResume(WebClientResponseException.Unauthorized.class,
                ignored -> Mono.error(new InvalidIdentityException()))   // → 401
        ...
        .flatMap(envelope -> {
            AuthUser user = envelope.data();
            ... headers.set(USER_ID_HEADER, user.id().toString());   // gắn danh tính đã xác minh
                headers.set(USER_ROLE_HEADER, user.role());
                headers.set("X-Internal-Secret", internalSecret);
            return chain.filter(verifiedExchange);                    // chuyển tiếp
        })
```

`Mono`, `flatMap`, `onErrorResume` là cú pháp **lập trình bất đồng bộ (reactive)** của Spring
Cloud Gateway. Đọc đơn giản: "gọi `/me` → nếu lỗi 401 thì trả 401 → nếu thành công thì gắn
header và chuyển tiếp".

### 5.3. auth-service kiểm tra token như thế nào (khi được hỏi `/me`)

File: [JwtAuthenticationFilter.java:28-52](../backend/auth-service/src/main/java/com/mindcare/auth_service/security/JwtAuthenticationFilter.java#L28-L52)

```java
String token = header.substring(7);                       // bỏ chữ "Bearer "
User user = userRepository.findByEmail(jwtUtil.extractEmail(token)).orElse(null);
var session = sessionRepository.findById(jwtUtil.extractSessionId(token)).orElse(null);
if (user != null && session != null
        && session.getUser().getId().equals(user.getId())  // phiên thuộc đúng user
        && session.getRevokedAt() == null                  // phiên chưa bị thu hồi (chưa logout)
        && session.getExpiresAt().isAfter(now)             // phiên chưa hết hạn
        && Boolean.TRUE.equals(user.getIsActive())         // tài khoản chưa bị khóa
        && jwtUtil.isTokenValid(token)) {                  // chữ ký đúng, token chưa hết hạn
    ... SecurityContextHolder.getContext().setAuthentication(authentication);  // "đã đăng nhập"
}
```

Phải đúng **cả 6 điều kiện** thì mới được coi là đã đăng nhập.

### 5.4. Service đích nhận danh tính

File: [GatewayUserAuthenticationFilter.java:36-97](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/shared/security/GatewayUserAuthenticationFilter.java#L36-L97)

```java
String suppliedSecret = request.getHeader(INTERNAL_SECRET_HEADER);
if (... !MessageDigest.isEqual(internalSecret.getBytes(...), suppliedSecret.getBytes(...))) {
    // secret sai → từ chối: request không đến từ Gateway
}
userId = UUID.fromString(headerValue.trim());                 // đọc X-User-Id
AuthenticatedUser principal = new AuthenticatedUser(userId, role);
... SecurityContextHolder.setContext(context);               // đặt làm "người dùng hiện tại"
```

`MessageDigest.isEqual` so sánh hai chuỗi trong thời gian cố định, để kẻ xấu không đoán
dần được secret qua thời gian phản hồi.

Sau đó, controller nào cũng lấy được user bằng:
```java
@AuthenticationPrincipal AuthenticatedUser authenticatedUser   // authenticatedUser.userId()
```

### 5.5. Khi token hết hạn

Web nhận 401 → interceptor trong [httpClient.ts:17-56](../frontend/web-app/src/shared/api/httpClient.ts#L17-L56):
```ts
if (isExpiredSession && tokenStorage.get()) {
  tokenStorage.clear();                                           // xóa token
  window.location.replace(`/login?reason=session-expired&...`);   // về trang đăng nhập
}
```
Trang đăng nhập đọc `reason=session-expired` và hiện "Phiên đăng nhập đã hết hạn".

---

## Phần 6. Luồng Ghi nhật ký cảm xúc

**Đây là luồng mẫu đầy đủ nhất, đi qua đủ mọi lớp.** Hiểu kỹ luồng này thì các chức năng
khác (sửa/xóa nhật ký, chỉ số sức khỏe, kế hoạch tự chăm sóc...) đều theo đúng khuôn này.

### 6.1. Sơ đồ

```text
EmotionDiaryPage (bấm "Lưu nhật ký")
   │ useMutation
   ▼
emotionApi.create  ──POST /api/v1/emotion-journals──► Gateway (Phần 5)
                                                         │
   ┌─────────────────────────────────────────────────────┘
   ▼
EmotionJournalController.createJournal   (@Valid kiểm tra CreateEmotionJournalRequest)
   ▼
EmotionJournalServiceImpl.createJournal  (chuẩn hóa nội dung, tạo entity)
   ▼
EmotionJournalRepository.saveAndFlush    (INSERT vào bảng)
   ▼
emotion_schema.emotion_journals
   ▲
EmotionJournalMapper.toResponse  (Entity → DTO)  ──► 201 Created + JSON ──► web
```

### 6.2. Giao diện

File: [EmotionDiaryPage.tsx:15-67](../frontend/web-app/src/features/emotion/pages/EmotionDiaryPage.tsx#L15-L67)

```tsx
// Các "state" — giá trị người dùng đang chọn trên form
const [emotion, setEmotion] = useState<EmotionLevel>();          // cảm xúc
const [note, setNote] = useState("");                            // ghi chú
const [energyLevel, setEnergyLevel] = useState<number>();        // 1–5
const [stressLevel, setStressLevel] = useState<number>();
const [sleepQuality, setSleepQuality] = useState<number>();

const createJournal = useMutation({
  mutationFn: () => emotionApi.create({
    emotionType: emotion!, content: note.trim(), energyLevel, stressLevel, sleepQuality,
  }),
  onSuccess: async () => {
    setEmotion(undefined); setNote(""); ...              // xóa trắng form
    await queryClient.invalidateQueries({ queryKey: ["emotion-history"] });  // tải lại lịch sử
    await queryClient.invalidateQueries({ queryKey: ["emotion-trends"] });   // tải lại biểu đồ
  },
});
...
<Button disabled={!emotion} loading={createJournal.isPending}
        onClick={() => createJournal.mutate()}>Lưu nhật ký</Button>
```

- `disabled={!emotion}`: chưa chọn cảm xúc thì nút bị mờ.
- `loading={createJournal.isPending}`: đang gửi thì nút hiện vòng xoay.
- `invalidateQueries`: báo React Query "dữ liệu lịch sử cũ rồi" → nó tự gọi lại API, danh sách cập nhật mà không cần F5.

### 6.3. Gọi API

File: [emotion.api.ts:5-8](../frontend/web-app/src/features/emotion/api/emotion.api.ts#L5-L8)

```ts
async create(payload: { emotionType: EmotionLevel; content: string; energyLevel?: number; ... }) {
  const { data } = await httpClient.post<EmotionJournal>("/api/v1/emotion-journals", payload);
  return data;
},
```

Body gửi đi trông như sau:
```json
{ "emotionType": "HAPPY", "content": "Hôm nay đi dạo", "energyLevel": 4, "stressLevel": 2, "sleepQuality": 3 }
```

### 6.4. DTO — quy tắc dữ liệu đầu vào

File: [CreateEmotionJournalRequest.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/dto/CreateEmotionJournalRequest.java#L10-L18)

```java
public record CreateEmotionJournalRequest(
        @NotNull EmotionType emotionType,          // bắt buộc, chỉ nhận VERY_HAPPY/HAPPY/NEUTRAL/SAD/STRESSED
        @MaxCodePoints(5_000) String content,      // tối đa 5000 ký tự
        @Min(1) @Max(5) Integer energyLevel,       // 1 đến 5, được bỏ trống
        @Min(1) @Max(5) Integer stressLevel,
        @Min(1) @Max(5) Integer sleepQuality,
        JournalEntrySource source
) { ... }
```

`record` là cách viết ngắn trong Java cho class chỉ chứa dữ liệu (tự có constructor, getter).
Tên trường trong record **phải trùng** tên trong JSON thì Spring mới tự điền được.

Gửi `"energyLevel": 9` → Spring trả **400** trước khi vào controller, kèm thông báo trường nào sai.

### 6.5. Controller

File: [EmotionJournalController.java:43-52](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/controller/EmotionJournalController.java#L43-L52)

```java
@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
public ResponseEntity<EmotionJournalResponse> createJournal(
        @AuthenticationPrincipal AuthenticatedUser authenticatedUser,   // ai đang gửi (từ Gateway)
        @Valid @RequestBody CreateEmotionJournalRequest request         // dữ liệu đã kiểm tra
) {
    EmotionJournalResponse response =
            emotionJournalService.createJournal(authenticatedUser.userId(), request);
    URI location = URI.create(BASE_PATH + "/" + response.id());
    return ResponseEntity.created(location).body(response);              // 201 Created
}
```

**Chú ý quan trọng:** `userId` lấy từ `authenticatedUser` (do Gateway xác minh), **không**
lấy từ body. Người dùng không thể ghi nhật ký vào tài khoản người khác.

### 6.6. Service

File: [EmotionJournalServiceImpl.java:59-76](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/service/EmotionJournalServiceImpl.java#L59-L76)

```java
@Override
@Transactional
public EmotionJournalResponse createJournal(UUID userId, CreateEmotionJournalRequest request) {
    ServiceValidator.requireUserId(userId);                               // phải có userId
    if (request == null || request.emotionType() == null) {
        throw new InvalidRequestException("INVALID_REQUEST", "emotionType must not be null");
    }
    EmotionJournalEntity entity = new EmotionJournalEntity(              // tạo 1 "dòng" mới
            userId,
            request.emotionType(),
            normalizeContent(request.content()),                          // làm sạch nội dung
            request.energyLevel(),
            request.stressLevel(),
            request.sleepQuality(),
            request.source()
    );
    return mapper.toResponse(repository.saveAndFlush(entity));           // lưu → chuyển thành DTO
}
```

`normalizeContent` ([dòng 176-191](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/service/EmotionJournalServiceImpl.java#L176-L191)):
đổi xuống dòng kiểu Windows thành kiểu chuẩn, cắt khoảng trắng hai đầu, chuỗi rỗng thành `null`,
quá 5000 ký tự thì báo lỗi `JOURNAL_CONTENT_TOO_LONG`.

**Sao kiểm tra 2 lần (DTO và service)?** DTO chặn ở cửa API. Service có thể được gọi từ
chỗ khác (test, chức năng khác), nên vẫn tự bảo vệ.

**Interface + Impl**: `EmotionJournalService` là interface (danh sách hàm), `EmotionJournalServiceImpl`
là cài đặt thật. Controller chỉ biết interface, sau này đổi cài đặt không phải sửa controller.

### 6.7. Entity — ánh xạ bảng

File: [EmotionJournalEntity.java:24-68](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/entity/EmotionJournalEntity.java#L24-L68)

```java
@Entity
@Table(name = "emotion_journals", schema = "emotion_schema")   // bảng emotion_schema.emotion_journals
@EntityListeners(AuditingEntityListener.class)                // tự điền created_at, updated_at
public class EmotionJournalEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)        // khóa chính, tự sinh UUID
    @Column(name = "id") private UUID id;

    @Column(name = "user_id", nullable = false) private UUID userId;

    @Enumerated(EnumType.STRING)                               // lưu chữ "HAPPY", không lưu số
    @Column(name = "emotion_type") private EmotionType emotionType;

    @Column(name = "content", columnDefinition = "TEXT") private String content;
    @Column(name = "energy_level") private Integer energyLevel;
    ...
    @CreatedDate @Column(name = "created_at") private OffsetDateTime createdAt;
    @Column(name = "deleted_at") private OffsetDateTime deletedAt;   // xóa mềm
}
```

Mỗi field Java ↔ một cột. `Hibernate` (thư viện ORM) tự chuyển object này thành câu `INSERT`.

**Xóa mềm**: khi xóa, không `DELETE` dòng mà chỉ ghi thời điểm vào `deleted_at`. Các truy
vấn đều lọc `deletedAt IsNull`. Nhật ký chỉ được xóa trong 15 phút đầu.

### 6.8. Repository

File: [EmotionJournalRepository.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/repository/EmotionJournalRepository.java#L14-L16)

```java
public interface EmotionJournalRepository extends JpaRepository<EmotionJournalEntity, UUID> {
    Optional<EmotionJournalEntity> findByIdAndUserIdAndDeletedAtIsNull(UUID id, UUID userId);
    ...
}
```

- Chỉ là **interface**, không có code bên trong. `JpaRepository` cho sẵn `save`, `saveAndFlush`, `findById`, `delete`...
- Tên hàm tự sinh SQL: `findByIdAndUserIdAndDeletedAtIsNull` →
  `SELECT ... WHERE id = ? AND user_id = ? AND deleted_at IS NULL`.
  Vì có điều kiện `user_id`, người A không lấy được nhật ký của người B.

### 6.9. Mapper

File: [EmotionJournalMapper.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/mapper/EmotionJournalMapper.java)

```java
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface EmotionJournalMapper {
    EmotionJournalResponse toResponse(EmotionJournalEntity entity);
}
```

**MapStruct** tự viết code chép từng field cùng tên từ Entity sang Response lúc biên dịch.
`unmappedTargetPolicy = ERROR`: nếu Response có field mà Entity không có, **build sẽ báo lỗi**,
tránh quên dữ liệu.

### 6.10. Bảng trong database

[V1__Init_Emotion_Schema.sql:9-17](../backend/emotion-service/src/main/resources/db/migration/V1__Init_Emotion_Schema.sql#L9-L17):
```sql
CREATE TABLE emotion_journals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    emotion_type VARCHAR(50) NOT NULL,
    content TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);
```

[V9__Daily_Check_In_Signals.sql](../backend/emotion-service/src/main/resources/db/migration/V9__Daily_Check_In_Signals.sql) thêm 3 cột sau này:
```sql
ALTER TABLE emotion_schema.emotion_journals
    ADD COLUMN energy_level INTEGER,
    ...
    ADD CONSTRAINT ck_emotion_journal_energy_level CHECK (energy_level BETWEEN 1 AND 5),
```

Đây là ví dụ thật về quy tắc "thêm cột thì viết migration mới, không sửa V1".

**Tự kiểm chứng:** mở pgAdmin (http://localhost:5050) → database `mindcare_db` →
`emotion_schema` → `emotion_journals` → View Data. Lưu một nhật ký trên web rồi refresh.

### 6.11. Khi dữ liệu sai — xử lý lỗi tập trung

[GlobalExceptionHandler.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/shared/web/GlobalExceptionHandler.java#L35) có `@RestControllerAdvice`, nghĩa là **bắt mọi lỗi** từ mọi controller
và đổi thành response chuẩn:

| Lỗi ném ra | Mã trả về |
|---|---|
| `InvalidRequestException`, lỗi `@Valid` | 400 |
| `ResourceNotFoundException` | 404 |
| `ResourceConflictException` | 409 |
| `BusinessException` | 422 |
| Lỗi khác không lường trước | 500 |

Nhờ vậy service chỉ cần `throw new ResourceNotFoundException(...)`, không phải tự lo trả về mã nào.

---

## Phần 7. Luồng Làm bài đánh giá và Cảnh báo nguy cơ

### 7.1. Sơ đồ

```text
[Danh sách bài] → bấm "Bắt đầu làm bài"
   │ GET /api/v1/assessments/PHQ-9        → trả câu hỏi + đáp án
   ▼
[Làm bài] (đáp án giữ trên trình duyệt, chưa gửi)
   │ bấm Nộp: POST /api/v1/assessments/PHQ-9/submissions
   │          Header Idempotency-Key: <UUID ngẫu nhiên>
   ▼
AssessmentServiceImpl.submitAssessment
   ├ đã nộp với key này chưa? → có thì trả lại kết quả cũ
   ├ trả lời đủ, đúng câu chưa?
   ├ AssessmentScoringPolicyRegistry.score → tổng điểm, mức độ, tín hiệu nguy cơ
   ├ lưu bảng assessment_results
   └ phát sự kiện "AssessmentSubmitted"
            ▼
AssessmentRiskListener → RiskServiceImpl.analyzeAssessmentResult
   └ có tín hiệu tự hại? → lưu cảnh báo (notified = false)
            ▼  (mỗi 5 giây)
RiskAlertNotificationDispatcher → POST auth-service /api/auth/internal/notifications
            ▼
auth-service lưu thông báo → đẩy tới web (WebSocket) / mobile (push)
```

### 7.2. Nộp bài

File: [AssessmentServiceImpl.java:122-217](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/assessment/service/AssessmentServiceImpl.java#L122-L217) (rút gọn):

```java
@Transactional
public AssessmentResultResponse submitAssessment(UUID userId, AssessmentCode assessmentCode,
                                                 String idempotencyKey, AssessmentSubmissionRequest request) {
    // (1) Lấy bài đang được phát hành, kiểm tra đúng phiên bản
    AssessmentEntity assessment = assessmentRepository
            .findByCodeAndStatusAndDeletedAtIsNull(code, AssessmentStatus.PUBLISHED)...;
    if (!assessment.getAssessmentVersion().equals(request.assessmentVersion()))
        throw new ResourceConflictException("ASSESSMENT_VERSION_CONFLICT", ...);

    // (2) Chống nộp trùng
    var previous = resultRepository.findByUserIdAndAssessment_IdAndIdempotencyKey...(userId, ..., key);
    if (previous.isPresent()) {
        if (!submissionHash.equals(previous.get().getSubmissionHash()))
            throw new ResourceConflictException("IDEMPOTENCY_CONFLICT", ...);  // cùng key, khác đáp án
        return toResultResponse(previous.get());                               // trả kết quả cũ
    }

    // (3) Mỗi câu phải có đúng 1 đáp án, đáp án phải thuộc câu đó
    for (QuestionEntity question : questions) {
        UUID selectedOptionId = submittedAnswers.remove(question.getId());
        if (selectedOptionId == null) throw new InvalidRequestException("INCOMPLETE_ASSESSMENT", ...);
        AnswerOptionEntity selectedOption = ... .orElseThrow(() ->
                new InvalidRequestException("INVALID_ANSWER_OPTION", ...));
        rawAnswers.add(selectedOption.getScoreValue());          // gom điểm từng câu
    }

    // (4) Tính điểm
    ScoringOutcome outcome = scoringPolicies.score(code, rawAnswers);

    // (5) Lưu kết quả
    AssessmentResultResponse response = toResultResponse(resultRepository.saveAndFlush(result));

    // (6) Phát sự kiện để phần cảnh báo xử lý
    events.publishEvent(new AssessmentSubmitted(userId, response));
    return response;
}
```

**Idempotency-Key là gì?** Mạng chậm, người dùng bấm "Nộp" 2 lần → 2 request giống nhau.
Web tạo một mã ngẫu nhiên cho mỗi lần nộp; server thấy mã đã dùng thì trả lại kết quả cũ
thay vì lưu thêm bản ghi.

### 7.3. Tính điểm

File: [AssessmentScoringPolicyRegistry.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/assessment/service/AssessmentScoringPolicyRegistry.java#L18-L95)

```java
public ScoringOutcome score(AssessmentCode code, List<Integer> rawAnswers) {
    int rawScore = switch (code) {
        case PSS_10 -> pss10Score(rawAnswers);                                   // có câu đảo điểm
        case PHQ_9, GAD_7, WHO_5 -> rawAnswers.stream().mapToInt(Integer::intValue).sum();  // cộng
        ...
    };
    return switch (code) {
        case PHQ_9 -> outcome(rawScore, null, phq9Level(rawScore), ..., phq9Signals(rawAnswers));
        case GAD_7 -> outcome(rawScore, null, gad7Level(rawScore), ...);
        case WHO_5 -> { int normalized = rawScore * 4;                           // đổi sang thang 100
                        ... normalized < 50 ? "LOW_WELL_BEING" : "ADEQUATE_WELL_BEING" ... }
        case PSS_10 -> outcome(rawScore, null, "TRACKING_ONLY", ...);            // chỉ theo dõi
    };
}

private String phq9Level(int score) {        // theo Kroenke 2001
    if (score < 5)  return "MINIMAL";        // 0–4   tối thiểu
    if (score < 10) return "MILD";           // 5–9   nhẹ
    if (score < 15) return "MODERATE";       // 10–14 vừa
    if (score < 20) return "MODERATELY_SEVERE"; // 15–19 khá nặng
    return "SEVERE";                         // 20–27 nặng
}

private List<RiskSignal> phq9Signals(List<Integer> answers) {
    int item9 = answers.get(8);              // câu 9 (đếm từ 0 nên là vị trí 8): ý nghĩ tự hại
    return item9 > 0
            ? List.of(new RiskSignal("SELF_HARM_ITEM", "PHQ9_ITEM_9", item9, "risk-phq9-item9-v1"))
            : List.of();
}

private int pss10Score(List<Integer> answers) {
    ...
    total += switch (index) { case 3, 4, 6, 7 -> 4 - value; default -> value; };
    // câu 4, 5, 7, 8 hỏi theo hướng tích cực nên phải đảo điểm (0↔4, 1↔3)
}
```

Mọi kết quả đều kèm câu **"Kết quả chỉ mang tính sàng lọc và hỗ trợ, không phải chẩn đoán y khoa."**

### 7.4. Tạo cảnh báo nguy cơ

**Sự kiện (event)**: service bài đánh giá không gọi trực tiếp service cảnh báo mà chỉ
"thông báo" rằng có bài vừa nộp. Ai quan tâm thì tự lắng nghe. Hai phần nhờ vậy không phụ
thuộc chặt vào nhau.

[AssessmentRiskListener.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/risk/service/AssessmentRiskListener.java#L14-L17):
```java
@TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
public void onSubmitted(AssessmentSubmitted event) {
    risk.analyzeAssessmentResult(event.userId(), event.result());
}
```
`BEFORE_COMMIT`: chạy **trong cùng giao dịch** với việc lưu kết quả. Tạo cảnh báo lỗi thì
kết quả bài cũng không được lưu, không có tình trạng lưu được một nửa.

[RiskServiceImpl.java:95-122, 179-189](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/risk/service/RiskServiceImpl.java#L95-L122):
```java
AlertDecision decision = decisionFor(result.riskSignals());   // có SELF_HARM_ITEM không?
if (decision == null) return Optional.empty();                // không → không cảnh báo

// Đã cảnh báo trong 24 giờ qua thì thôi, tránh làm phiền
if (repository.existsBy...CreatedAtGreaterThanEqual(userId, deduplicationKey, now.minus(decision.cooldown())))
    return Optional.empty();

PsychologicalAlertLogEntity alert = new PsychologicalAlertLogEntity(userId, "HIGH", safeMessage, ...);
repository.saveAndFlush(alert);                               // lưu, notified = false
```

### 7.5. Gửi thông báo — mẫu Outbox

[RiskAlertNotificationDispatcher.java](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/risk/notification/RiskAlertNotificationDispatcher.java#L51-L71)
chạy **mỗi 5 giây** (`@Scheduled(fixedDelayString = "${app.risk-notifications.poll-ms:5000}")`, nghĩa là lấy từ cấu hình, mặc định 5000 ms):
```java
try {
    client.send(alert);                            // gọi auth-service
    riskService.markAlertNotified(alert.getId());  // thành công → notified = true
} catch (RuntimeException failure) {
    log.warn("... outcome=retry ...");             // thất bại → giữ nguyên, 5 giây sau thử lại
}
```

**Tại sao không gọi auth-service ngay lúc nộp bài?** Nếu auth-service đang tắt, lời gọi thất
bại và cảnh báo **mất**. Ở cách này, cảnh báo đã nằm an toàn trong DB, chỉ khi gửi được mới
đánh dấu xong. Kỹ thuật này gọi là **Outbox pattern**.

---

## Phần 8. Luồng Chat với AI (RAG)

### 8.1. RAG là gì — giải thích đơn giản

Nếu hỏi thẳng Gemini, nó trả lời theo những gì nó "nhớ", có thể **bịa**. RAG
(Retrieval-Augmented Generation) giống **thi được mở tài liệu**:

1. **Retrieval (tìm)**: tìm trong kho tài liệu đã được admin duyệt những đoạn liên quan nhất tới câu hỏi.
2. **Augmented (bổ sung)**: dán các đoạn đó vào prompt, đánh số `[Nguồn 1]`, `[Nguồn 2]`...
3. **Generation (sinh)**: yêu cầu Gemini **chỉ** trả lời dựa trên các nguồn đó và ghi rõ dùng nguồn nào.

### 8.2. Sơ đồ

```text
AiChatPage ──WebSocket /ws/ai (hoặc POST /api/ai/chat)──► Gateway ──► ai-service
   ▼
ChatExecutionService      giới hạn 12 câu/phút, chống gửi trùng
   ▼
AiConversationService     lưu câu hỏi, lấy 6 tin nhắn gần nhất
   ▼
RagChatService.chat
   ├ câu chào hỏi? → trả lời có sẵn, KHÔNG gọi AI
   ├ CrisisRiskDetector     dò từ khóa khủng hoảng
   ├ EmbeddingService       câu hỏi → vector 768 số (Gemini embedding)
   ├ KnowledgeVectorRepository.search   tìm đoạn tài liệu (vector + từ khóa)
   ├ ghép prompt + gọi Gemini
   └ kiểm tra [Nguồn N] hợp lệ
   ▼
lưu câu trả lời → trả về kèm danh sách nguồn
```

### 8.3. Phát hiện khủng hoảng

File: [CrisisRiskDetector.java:10-46](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/CrisisRiskDetector.java#L10-L46)

```java
private static final Pattern EXPLICIT = Pattern.compile(
    "\\b(tu sat|tu hai|hai ban than|muon chet|khong muon song|...|kill myself|hurt myself)\\b");
private static final Pattern AMBIGUOUS = Pattern.compile(
    "\\b(tuyet vong|khong con ly do de song|muon bien mat|vo dung|...)\\b");
private static final Pattern IMMINENT = Pattern.compile(
    "\\b(ngay bay gio|toi nay|da co ke hoach|co dao|co thuoc|...)\\b");

public RiskLevel detect(String message) {
    String normalized = normalize(message);                 // "Tôi muốn chết" → "toi muon chet"
    normalized = NEGATED_INTENT.matcher(normalized).replaceAll(" ");   // bỏ "không có ý định tự sát"
    if (EDUCATIONAL.matcher(normalized).matches()) return RiskLevel.NONE;   // "tự sát là gì" → hỏi kiến thức
    if (EXPLICIT.matcher(normalized).find())
        return IMMINENT.matcher(normalized).find() ? RiskLevel.IMMINENT : RiskLevel.EXPLICIT;
    return AMBIGUOUS.matcher(normalized).find() ? RiskLevel.CHECK_IN : RiskLevel.NONE;
}

private String normalize(String input) {
    // chữ thường → bỏ dấu tiếng Việt → đ thành d → bỏ ký tự đặc biệt
}
```

| Mức | Ví dụ | Hệ thống làm gì |
|---|---|---|
| NONE | "Làm sao ngủ ngon hơn?" | Trả lời bình thường |
| CHECK_IN | "Mình thấy tuyệt vọng" | Hỏi thăm, cho phép dùng tài liệu an toàn |
| EXPLICIT | "Mình muốn chết" | Hướng dẫn tìm hỗ trợ, số khẩn cấp 115 |
| IMMINENT | "Mình muốn chết ngay tối nay" | Ưu tiên tuyệt đối: gọi cấp cứu, có người ở bên |

Lý do bỏ dấu trước khi so khớp: người dùng có thể gõ có dấu hoặc không dấu, đưa về một dạng
thì chỉ cần một danh sách từ khóa.

### 8.4. Tìm tài liệu — tìm kiếm lai (hybrid search)

File: [KnowledgeVectorRepository.java:33-81](../backend/ai-service/src/main/java/com/mindcare/ai_service/repository/KnowledgeVectorRepository.java#L33-L81)

Một câu SQL chia 5 bước (mỗi bước là một `WITH ... AS`):

```sql
WITH eligible AS (           -- (1) Chỉ lấy tài liệu: đang bật, đã DUYỆT, nguồn hạng A/B,
    ...                      --     chưa hết hạn, link https
    WHERE d.is_active = TRUE AND d.review_status = 'APPROVED' AND d.source_tier IN ('A','B') ...
), semantic AS (             -- (2) Tìm theo NGHĨA: khoảng cách giữa vector câu hỏi và vector đoạn văn
    SELECT *, 1 - (embedding <=> ?::vector) AS similarity,    -- <=> là khoảng cách cosine (pgvector)
           row_number() OVER (ORDER BY embedding <=> ?::vector) AS rank
    FROM eligible WHERE 1 - (embedding <=> ?::vector) >= ?   -- độ giống tối thiểu 0.35
), lexical AS (              -- (3) Tìm theo TỪ KHÓA: full-text search của PostgreSQL
    SELECT *, ts_rank_cd(search_vector, plainto_tsquery('simple', ?)) AS lexical_score, ...
), fused AS (                -- (4) GỘP hai danh sách bằng Reciprocal Rank Fusion
    SELECT ..., coalesce(1.0/(60 + s.rank), 0) + coalesce(1.0/(60 + l.rank), 0) AS score
    FROM semantic s FULL OUTER JOIN lexical l ON s.chunk_id = l.chunk_id
), diversified AS (          -- (5) Mỗi tài liệu tối đa 2 đoạn, để nguồn đa dạng
    ...
)
SELECT * FROM diversified WHERE document_rank <= 2 ORDER BY score DESC LIMIT ?
```

**Vector (embedding) là gì?** Gemini biến một câu thành dãy 768 con số. Hai câu **cùng nghĩa**
thì hai dãy số **gần nhau**, dù dùng từ khác nhau. Ví dụ "mất ngủ" và "khó ngủ về đêm" có
vector gần nhau. **pgvector** là tiện ích giúp PostgreSQL lưu và so sánh các vector này.

**Sao phải dùng cả hai cách?**
- Tìm theo nghĩa giỏi hiểu ý nhưng có thể bỏ sót tên riêng, thuật ngữ như "PHQ-9".
- Tìm theo từ khóa bắt chính xác thuật ngữ nhưng không hiểu từ đồng nghĩa.
- Gộp lại thì bù cho nhau.

**Reciprocal Rank Fusion (RRF)**: đoạn đứng hạng 1 bên nghĩa được 1/61 điểm, hạng 2 được
1/62... Cộng điểm từ hai bên. Đoạn được **cả hai cách** xếp cao sẽ có tổng điểm cao nhất.

### 8.5. Ghép prompt và gọi Gemini

File: [RagChatService.java:70-149](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/RagChatService.java#L70-L149)

```java
// Đánh số các đoạn tìm được
String contextText = ... "[Nguồn " + (index + 1) + ": " + title + "]\n" + content ...;

String system = """
        Bạn là trợ lý hỗ trợ sức khỏe tinh thần của MindCare. ...
        QUY TẮC CĂN CỨ:
        - Chỉ dùng thông tin sức khỏe có trong NGỮ CẢNH. Không bổ sung kiến thức ngoài nguồn.
        - Mỗi nhận định sức khỏe ... phải có citation ngay sau câu, đúng dạng [Nguồn N].
        - Nếu ngữ cảnh không đủ, nói rõ chưa có đủ nguồn tin cậy. Không bịa thông tin hoặc citation.
        - Công cụ sàng lọc không phải chẩn đoán. Không kê thuốc ...
        """;
String prompt = "NGỮ CẢNH ĐÃ KIỂM CHỨNG:\n" + contextText
        + "\n\nHỘI THOẠI GẦN ĐÂY:\n" + conversation
        + "\n\nTIN NHẮN HIỆN TẠI CỦA NGƯỜI DÙNG:\n" + request.question();

if (contexts.isEmpty()) return fallback(...);     // không tìm thấy tài liệu → KHÔNG gọi AI

String answer = geminiClient.generate(system, prompt);

// AI ghi [Nguồn 5] mà chỉ có 3 nguồn? → yêu cầu viết lại 1 lần
if (!citationsAreValid(answer, citedNumbers, contexts.size())) {
    answer = geminiClient.generate(system, prompt + "YÊU CẦU SỬA CÂU TRẢ LỜI: ...");
}
// Vẫn sai → trả câu an toàn mặc định, không đưa ra nhận định
if (!citationsAreValid(...)) return fallback(...);

// Chỉ trả về những nguồn AI thực sự đã trích
List<RagChatResponse.Source> sources = ... .filter(index -> validatedCitations.contains(index + 1)) ...;
```

- **Ngoại lệ — câu hỏi làm rõ**: nếu câu hỏi của người dùng chưa rõ, AI được phép chỉ hỏi lại
  một câu ngắn mà không cần `[Nguồn N]` (hàm `isClarifyingQuestion`). Điều kiện chặt: tối đa 250 ký
  tự, đúng một dấu `?` ở cuối, không có câu khẳng định đứng trước, và **chỉ áp dụng khi không có
  tín hiệu khủng hoảng**. Có nguy cơ thì vẫn bắt buộc trích nguồn an toàn.
- **System prompt**: "luật chơi" cho AI. **Prompt**: tài liệu + lịch sử + câu hỏi.
- Gemini lỗi hoặc mất mạng → vẫn trả câu trả lời an toàn, kèm hướng dẫn khẩn cấp nếu có nguy cơ.

### 8.6. Admin thêm tài liệu cho AI

```text
Upload PDF/DOCX/TXT (bắt buộc có link nguồn)  → trạng thái "chờ duyệt", CHƯA dùng cho AI
   ▼ admin bấm Duyệt
TrustedSourcePolicy: xếp hạng nguồn (A/B...)
   ▼
DocumentChunker: cắt văn bản thành đoạn ~1800 ký tự, chồng nhau 250 ký tự
   ▼
Gemini embedding: mỗi đoạn → vector 768 số
   ▼
lưu bảng ai_schema.knowledge_chunks
```

[DocumentChunker.java:22-47](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/DocumentChunker.java#L22-L47): cố gắng cắt ở **cuối câu** (dấu `.`, `!`, `?`) để không cắt đôi một câu.
Hai đoạn liền nhau **chồng lên nhau 250 ký tự**, để ý nằm ở ranh giới vẫn có đủ ngữ cảnh.

**Sao phải cắt nhỏ?** Một tài liệu có thể dài hàng chục trang. Đưa cả vào prompt thì quá dài
và tốn tiền; cắt nhỏ thì chỉ đưa đúng đoạn liên quan.

---

## Phần 9. Dự đoán bằng Machine Learning

### 9.1. Quy trình

```text
 ai-ml/ml-training (Python)                     backend/ai-service (Java)
 ─────────────────────────                      ─────────────────────────
 Dữ liệu công khai (PMData, LifeSnaps)
   ▼ prepare_lifesnaps.py: làm sạch, tạo đặc trưng
   ▼ train_*.py: huấn luyện RandomForest
   ▼ đánh giá trên người chưa từng thấy
   ▼ xuất file .onnx  ───────────────────────►  StressModelRuntime nạp file .onnx
                                                 nhận 25 con số → trả điểm stress 1–5
```

### 9.2. Chạy model trong Java

File: [StressModelRuntime.java:24-58](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/StressModelRuntime.java#L24-L58)

```java
public StressModelRuntime(StressModelProperties properties) throws OrtException {
    Path modelPath = Path.of(properties.path());                // ai-ml/ml-training/models/stress-classifier-v3.onnx
    environment = OrtEnvironment.getEnvironment();
    session = environment.createSession(modelPath.toString(), ...);   // nạp model 1 lần lúc khởi động
}

public Prediction predict(float[] features) {
    if (features.length != properties.expectedFeatures())       // phải đúng 25 đặc trưng
        throw new IllegalArgumentException(...);
    OnnxTensor input = OnnxTensor.createTensor(environment, FloatBuffer.wrap(features), new long[]{1, 25});
    OrtSession.Result result = session.run(Map.of(inputName, input));   // chạy model
    long[] labels = (long[]) result.get(0).getValue();                  // điểm dự đoán
    float[][] probabilities = (float[][]) result.get(1).getValue();     // xác suất từng điểm
    int stressScore = Math.toIntExact(labels[0]);
    return new Prediction(stressScore, relativeLevel(stressScore), probabilities[0][stressScore - 1], ...);
}
// relativeLevel: <3 BELOW_NORMAL, =3 NORMAL, >3 ABOVE_NORMAL
```

25 đặc trưng: nhịp tim trung bình/độ lệch, số bước, phút ngủ, hiệu suất ngủ, ngủ sâu/REM/thức
giấc, nhịp tim nghỉ, và xu hướng 3 ngày/7 ngày của một số chỉ số.

### 9.3. Ba model

| Model | Huấn luyện | Chạy ở | Vào → Ra |
|---|---|---|---|
| Stress | [train_pmdata.py](../ai-ml/ml-training/src/train_pmdata.py) | StressModelRuntime (Java + ONNX) | 25 đặc trưng → điểm stress 1–5 |
| Ngủ, bước chân, nhịp tim nghỉ ngày mai | [train_lifesnaps.py](../ai-ml/ml-training/src/train_lifesnaps.py) | [WellnessModelRuntime](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/WellnessModelRuntime.java#L47-L53) | 42 đặc trưng → 3 con số |
| Thời lượng ngủ | (không có script trong repo) | [sleep-service/app.py](../backend/sleep-service/app.py#L68-L87) (Python FastAPI) | 7 đặc trưng → số phút ngủ |

**Sao dùng ONNX?** Model huấn luyện bằng Python (scikit-learn), backend viết bằng Java. ONNX là
định dạng chung, giúp Java chạy được model Python mà không cần dựng thêm server Python.

**Đánh giá "trên người chưa từng thấy"**: dữ liệu chia theo **người**, không chia theo ngày. Người
trong tập test không xuất hiện lúc huấn luyện. Nhờ vậy kết quả phản ánh đúng việc dùng cho người
dùng mới.

Kết quả chỉ là **gợi ý wellness, không phải chẩn đoán y khoa**.

---

## Phần 10. Thực hành sửa code

### 10.1. Bảng tra nhanh: thầy bảo sửa X thì sửa ở đâu?

| Yêu cầu | Sửa ở đâu |
|---|---|
| Đổi thời hạn đăng nhập 24h → 1h | `expiration-ms` trong [auth-service/application.yml:33](../backend/auth-service/src/main/resources/application.yml#L33) → `3600000`. Khởi động lại auth-service. |
| Mật khẩu tối thiểu 10 ký tự | [PasswordPolicy.java](../backend/auth-service/src/main/java/com/mindcare/auth_service/service/PasswordPolicy.java#L7) (backend) **và** `schema` trong [RegisterPage.tsx](../frontend/web-app/src/features/auth/pages/RegisterPage.tsx#L11) (web) |
| Đổi ngưỡng mức độ PHQ-9 | `phq9Level` trong [AssessmentScoringPolicyRegistry.java:80-87](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/assessment/service/AssessmentScoringPolicyRegistry.java#L80-L87) |
| Thêm từ khóa khủng hoảng | Thêm vào `EXPLICIT` hoặc `AMBIGUOUS` trong [CrisisRiskDetector.java:10-15](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/CrisisRiskDetector.java#L10-L15), **viết không dấu** |
| Nhật ký tối đa 2000 ký tự | `@MaxCodePoints` trong [CreateEmotionJournalRequest](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/journal/dto/CreateEmotionJournalRequest.java#L13) **và** hằng `MAX_CONTENT_CODE_POINTS` trong service |
| Đổi số câu chat / phút | `ai.chat.requests-per-minute` (mặc định 12), đọc ở [ChatExecutionService.java:31](../backend/ai-service/src/main/java/com/mindcare/ai_service/service/ChatExecutionService.java#L31) |
| Đổi thời gian chờ cảnh báo lặp lại (24h) | `Duration.ofHours(24)` trong `decisionFor` của [RiskServiceImpl.java:179-189](../backend/emotion-service/src/main/java/com/mindcare/emotionservice/risk/service/RiskServiceImpl.java#L179-L189) |
| Đổi chữ trên nút "Lưu nhật ký" | [EmotionDiaryPage.tsx:67](../frontend/web-app/src/features/emotion/pages/EmotionDiaryPage.tsx#L67) |

**Mẹo tìm code khi không nhớ**: nhấn `Ctrl+Shift+F` trong VS Code, gõ đoạn chữ hiện trên giao
diện (ví dụ "Lưu nhật ký") hoặc đường dẫn API (ví dụ `emotion-journals`). Từ đó lần theo luồng.

### 10.2. Bài tập lớn: thêm trường "Địa điểm" cho nhật ký

Làm đúng thứ tự **từ database lên giao diện**. Mỗi bước dưới đây là code thật cần viết.

**Bước 1 — Migration mới.** Tạo file
`backend/emotion-service/src/main/resources/db/migration/V17__Add_Journal_Location.sql`
(số tiếp theo sau V16):
```sql
ALTER TABLE emotion_schema.emotion_journals
    ADD COLUMN location VARCHAR(100);
```

**Bước 2 — Entity** `EmotionJournalEntity.java`: thêm field và nhận nó trong constructor đầy đủ.
```java
@Column(name = "location", length = 100)
private String location;
```
Constructor 7 tham số thêm `String location` ở cuối và gán `this.location = location;`.
Các constructor ngắn hơn gọi `this(..., null)`.

**Bước 3 — Request DTO** `CreateEmotionJournalRequest.java`: thêm vào cuối record
```java
@Size(max = 100) String location
```
(nhớ `import jakarta.validation.constraints.Size;`). Hai constructor phụ truyền thêm `null`.

**Bước 4 — Response DTO** `EmotionJournalResponse.java`: thêm `String location` vào record.
Vì Mapper đặt `unmappedTargetPolicy = ERROR`, nếu quên bước 2 thì build sẽ báo lỗi, giúp bạn
phát hiện thiếu sót.

**Bước 5 — Service** `EmotionJournalServiceImpl.createJournal`: truyền thêm `request.location()`
khi tạo entity.

**Bước 6 — Web.**
- [emotion.types.ts](../frontend/web-app/src/features/emotion/types/emotion.types.ts): thêm `location: string | null;` vào `EmotionJournal`.
- [emotion.api.ts](../frontend/web-app/src/features/emotion/api/emotion.api.ts): thêm `location?: string` vào kiểu `payload` của `create`.
- [EmotionDiaryPage.tsx](../frontend/web-app/src/features/emotion/pages/EmotionDiaryPage.tsx):
  ```tsx
  const [location, setLocation] = useState("");
  // trong mutationFn:  emotionApi.create({ ..., location: location.trim() || undefined })
  // trong onSuccess:   setLocation("");
  // trong form:
  <Input label="Địa điểm" value={location} onChange={(e) => setLocation(e.target.value)} />
  ```

**Bước 7 — Kiểm tra.**
```powershell
mvn -f backend/emotion-service/pom.xml verify      # build + test backend
cd frontend/web-app; npm run typecheck              # kiểm tra kiểu TypeScript
```
Khởi động lại hệ thống → ghi nhật ký có địa điểm → xem pgAdmin có cột `location` chứa dữ liệu.

Một số test có sẵn dùng constructor cũ có thể báo lỗi biên dịch. Đọc thông báo lỗi, mở đúng
file test, thêm tham số `null`. Sửa được bước này chứng tỏ bạn hiểu code.

Làm xong, dùng `git stash` hoặc `git checkout -- .` để trả code về như cũ (nếu không muốn giữ).

---

## Phần 11. Câu hỏi thầy hay hỏi

**Hỏi: Tại sao dùng microservice mà không làm một khối (monolith)?**
Mỗi miền nghiệp vụ tách riêng. ai-service dùng thư viện nặng (ONNX, đọc PDF) và gọi API bên
ngoài; nếu nó lỗi hay chậm thì đăng nhập và ghi nhật ký vẫn chạy. Mỗi service cũng có
database schema riêng nên sửa bảng của service này không ảnh hưởng service khác.

**Hỏi: Gateway để làm gì?**
Là cổng vào duy nhất: client chỉ cần biết một địa chỉ; việc xác minh đăng nhập làm ở một chỗ;
các service bên trong không lộ ra ngoài; chặn endpoint nội bộ và header giả mạo.

**Hỏi: Mật khẩu lưu thế nào?**
Băm BCrypt có salt, không dịch ngược được. Đăng nhập thì băm mật khẩu nhập vào rồi so sánh.

**Hỏi: JWT gồm gì? Đăng xuất làm sao khi JWT không thu hồi được?**
JWT chứa email, userId, role, sessionId, thời hạn, có chữ ký HMAC. Mỗi JWT gắn với một dòng
trong `user_sessions`; đăng xuất thì ghi `revoked_at`, lần kiểm tra sau (qua `/me`) sẽ bị từ chối.

**Hỏi: Làm sao service biết ai đang gọi? Người dùng A có đọc được nhật ký của B không?**
Gateway xác minh token rồi gắn `X-User-Id`. Service lấy userId từ đó, không bao giờ từ body.
Mọi truy vấn đều có điều kiện `user_id = ?`, nên A không thể đọc dữ liệu của B.

**Hỏi: Flyway để làm gì?**
Quản lý thay đổi cấu trúc DB theo phiên bản. Ai chạy project cũng có DB giống hệt. Hibernate
chỉ ở chế độ `validate` (kiểm tra entity khớp bảng), không tự sửa bảng.

**Hỏi: Hệ thống không còn chức năng chuyên gia, sao `V1__Init_Auth_Schema.sql` vẫn tạo `ROLE_EXPERT`?**
Migration là lịch sử thay đổi database, giống lịch sử commit, không được sửa file cũ. Nếu sửa V1,
Flyway phát hiện checksum thay đổi và service không khởi động được. Vì vậy dự án viết migration
mới để gỡ: `V6` đánh dấu các trường chuyên gia là ngừng dùng, `V7__remove_expert_capabilities.sql`
chuyển user ROLE_EXPERT về ROLE_USER, xóa role, xóa các cột/bảng chuyên gia và schema đặt lịch.
Chạy từ V1 đến V13 của auth-service thì database cuối cùng không còn gì về chuyên gia.

**Hỏi: Nộp bài 2 lần do mạng lag thì sao?**
Mỗi lần nộp có `Idempotency-Key` riêng. Server thấy key đã dùng thì trả lại kết quả cũ.

**Hỏi: AI có bịa không? Làm sao hạn chế?**
Dùng RAG: chỉ trả lời dựa trên tài liệu admin đã duyệt, bắt buộc trích nguồn `[Nguồn N]`, nguồn
sai thì bắt viết lại, vẫn sai thì trả câu an toàn. Không tìm được tài liệu thì không gọi AI.

**Hỏi: Người dùng có ý định tự hại thì hệ thống làm gì?**
Hai chỗ: (1) chat — `CrisisRiskDetector` dò từ khóa, trả hướng dẫn khẩn cấp; (2) bài PHQ-9 — câu 9
lớn hơn 0 thì tạo cảnh báo mức HIGH và gửi thông báo. Hệ thống không thay thế cấp cứu và nói rõ điều đó.

**Hỏi: Model ML được đánh giá thế nào?**
Chia dữ liệu theo người (người trong tập test chưa từng xuất hiện lúc huấn luyện). Model stress
dùng leave-one-participant-out trên 1.680 mẫu của 16 người.

**Hỏi: Tại sao chọn PostgreSQL?**
Vừa lưu dữ liệu quan hệ (user, nhật ký), vừa có `pgvector` để tìm kiếm vector cho RAG, vừa có
full-text search. Một database làm được cả ba việc, không cần thêm hệ thống khác.

---

## Phần 12. Hạn chế của hệ thống

Nên **chủ động nói** trong phần kết luận / hướng phát triển:

- Không có refresh token: hết 24h phải đăng nhập lại.
- Phát hiện khủng hoảng dựa trên từ khóa, có thể bỏ sót cách nói vòng vo hoặc tiếng lóng.
- Cảnh báo nguy cơ từ bài đánh giá chỉ dựa trên câu 9 PHQ-9; tổng điểm cao không tự tạo cảnh báo.
- Model ML huấn luyện trên dữ liệu công khai nước ngoài, chưa kiểm chứng trên người dùng Việt Nam.
- Web có 2 thư mục thông báo trùng chức năng (`features/notification` và `features/notifications`), backend cũng giữ 2 bộ endpoint.
- Mobile có màn hình nằm lẫn ở `src/screens/` và `src/features/`.
- `run-all.ps1` không tự khởi động `sleep-service`; phải chạy riêng `backend/sleep-service/start.ps1`.

---

## Phần 13. Từ điển thuật ngữ

| Thuật ngữ | Nghĩa |
|---|---|
| Annotation (`@...`) | Nhãn dán trong Java, báo cho Spring biết vai trò của class/hàm |
| API / Endpoint | Địa chỉ mà backend nhận yêu cầu, ví dụ `POST /api/auth/login` |
| BCrypt | Thuật toán băm mật khẩu, có salt, chậm có chủ đích để chống dò |
| Chunk | Một đoạn nhỏ được cắt từ tài liệu dài |
| Component (React) | Hàm trả về một phần giao diện |
| CORS | Quy tắc trình duyệt: web ở địa chỉ A có được gọi API ở địa chỉ B không. Gateway cho phép `localhost:5173` |
| DTO | Object chứa dữ liệu vào/ra API, tách biệt với entity |
| Embedding / Vector | Dãy số đại diện cho nghĩa của một câu |
| Entity | Class Java tương ứng một bảng trong DB |
| Flyway / Migration | Công cụ và các file SQL đánh số để tạo/sửa bảng theo phiên bản |
| Gateway | Cổng vào duy nhất, định tuyến và kiểm tra đăng nhập |
| Hash | Biến đổi một chiều, không dịch ngược được |
| Hibernate / JPA / ORM | Thư viện tự chuyển object Java ↔ dòng trong bảng, không cần viết SQL tay |
| Hook (React) | Hàm `use...` dùng trong component: `useState`, `useQuery`... |
| Idempotency | Gửi một yêu cầu nhiều lần cũng chỉ có tác dụng như một lần |
| Interceptor | Đoạn code chạy tự động trước/sau mọi request |
| JWT | Thẻ đăng nhập dạng chuỗi có chữ ký |
| Mapper (MapStruct) | Tự sinh code chuyển Entity → DTO |
| Microservice | Chia hệ thống thành nhiều service nhỏ chạy độc lập |
| ONNX | Định dạng model AI dùng được ở nhiều ngôn ngữ |
| Outbox pattern | Lưu việc cần gửi vào DB trước, gửi sau, thất bại thì thử lại |
| pgvector | Tiện ích PostgreSQL để lưu và so sánh vector |
| Prompt / System prompt | Nội dung gửi cho AI / luật chơi cho AI |
| RAG | AI tìm tài liệu trước rồi mới trả lời dựa trên tài liệu |
| React Query | Thư viện quản lý gọi API và cache trên web |
| Repository | Lớp đọc/ghi DB, Spring tự sinh SQL từ tên hàm |
| Schema (DB) | Nhóm bảng; mỗi service một schema |
| Service (lớp) | Lớp chứa logic nghiệp vụ |
| Soft delete | Không xóa dòng, chỉ đánh dấu `deleted_at` |
| Transaction (`@Transactional`) | Nhóm thao tác "tất cả hoặc không gì cả" |
| WebSocket | Kết nối hai chiều luôn mở, server chủ động đẩy tin (chat, thông báo) |
