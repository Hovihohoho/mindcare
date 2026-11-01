# MindCare Auth Service

Tài khoản đăng ký mới cần một mã xác minh email gồm sáu chữ số trước khi đăng nhập. Mã hết hạn sau 30 phút, được gắn với địa chỉ email nhận mã và chỉ được lưu dưới dạng hash SHA-256. Người dùng ở trạng thái chờ (pending) không thể đăng nhập cho đến khi chủ hộp thư nhập mã.

Khi phát triển cục bộ, khởi động Mailpit từ thư mục `infrastructure`:

```powershell
docker compose up -d mailpit
```

- SMTP: `localhost:1025`
- Hộp thư Mailpit: `http://localhost:8025`

Cấu hình SMTP cho môi trường production được cung cấp qua `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_AUTH` và `SMTP_STARTTLS`.

## Gửi mã xác minh tới hộp thư Gmail thật

Dùng một tài khoản gửi riêng đã bật Xác minh 2 bước (2-Step Verification) của Google, sau đó tạo một Mật khẩu ứng dụng (App Password). Không dùng mật khẩu tài khoản Google thông thường.

Trong cửa sổ PowerShell dùng để khởi động `backend/auth-service`:

```powershell
$env:SPRING_PROFILES_ACTIVE="real-email"
$env:SMTP_USERNAME="your-sender@gmail.com"
$env:SMTP_PASSWORD="your-16-character-app-password"
$env:MAIL_FROM="your-sender@gmail.com"
$env:FRONTEND_URL="http://localhost:5173"
.\mvnw.cmd spring-boot:run
```

Profile `real-email` sử dụng `smtp.gmail.com:587`, xác thực SMTP, bắt buộc STARTTLS, có timeout mạng và kiểm tra kết nối SMTP ngay khi khởi động. Profile này không có thông tin đăng nhập mặc định, vì vậy service sẽ từ chối khởi động khi thiếu thông tin đăng nhập hoặc khi Gmail từ chối chúng.

Việc đăng ký và gửi mail xác minh chạy trong cùng một transaction cơ sở dữ liệu. Nếu Gmail từ chối gửi ngay lập tức, việc đăng ký sẽ bị rollback. Một SMTP server vẫn có thể chấp nhận thư gửi tới một hộp thư đúng cú pháp nhưng không tồn tại và trả thư về (bounce) sau đó; tài khoản đang chờ đó không thể kích hoạt hay đăng nhập vì không ai nhận được mã xác minh của nó.

Từ thư mục gốc của repository, `scripts/run-all.ps1` tuân theo `SPRING_PROFILES_ACTIVE=real-email` trong `.env`. Dùng `-UseRealEmail` để bắt buộc dùng Gmail SMTP hoặc `-UseMailpit` để bắt buộc dùng Mailpit cục bộ. Mailpit sẽ được khởi động tự động khi được chọn.
