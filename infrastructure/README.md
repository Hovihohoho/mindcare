# Hạ tầng cục bộ của MindCare

## Khởi động

```powershell
docker compose up -d
docker compose ps
```

Chạy các lệnh này từ thư mục `infrastructure`. Nếu cần thay đổi thông tin đăng nhập
cục bộ, hãy sao chép `.env.example` thành `.env` trước.

## Kết nối PostgreSQL

| Thiết lập | Giá trị |
| --- | --- |
| Host | `localhost` |
| Cổng | `5433` |
| Cơ sở dữ liệu | `mindcare_db` |
| Tên đăng nhập | `postgres_admin` |
| Mật khẩu | `secretpassword` |
| JDBC URL | `jdbc:postgresql://localhost:5433/mindcare_db` |

Các service chạy bên trong Docker phải dùng `postgres` làm host và cổng `5432`
thay cho các giá trị phía máy host ở trên.

## pgAdmin

- URL: `http://localhost:5050`
- Email: `admin@mindcare.com`
- Mật khẩu: `admin`

Đây chỉ là các giá trị mặc định cho môi trường phát triển. Không dùng lại chúng cho
môi trường staging hoặc production.

## Mailpit

- Hộp thư: `http://localhost:8025`
- SMTP: `localhost:1025`

Mailpit thu giữ các email xác thực trên máy cục bộ và không gửi chúng ra Internet công cộng.

## Dữ liệu demo

Khởi động toàn bộ ứng dụng và nạp bộ dữ liệu demo có tính idempotent (chạy lại nhiều
lần vẫn cho cùng kết quả) bằng lệnh:

```powershell
$env:GEMINI_API_KEY="your-key"
.\run-all.ps1 -SeedDemo
```

Chạy lại lệnh sẽ cập nhật chính các bản ghi demo đó thay vì tạo bản trùng lặp. Các tài
khoản demo dùng mật khẩu `MindCare@123`. Một số tài khoản đăng nhập hữu ích:

| Vai trò | Email |
| --- | --- |
| Quản trị viên | `admin@mindcare.local` |
| Người dùng | `user1@mindcare.local` đến `user6@mindcare.local` |

Tính năng tự chăm sóc (self-care) dùng tài khoản seed sẵn có `user1@mindcare.local` và
các mẫu tĩnh `STRESS_WHO_V1` và `SLEEP_WELLNESS_V1`. API sẽ tạo mới hoặc dùng lại hai
kế hoạch ở trạng thái ACTIVE; bước seed dữ liệu hoàn thành chỉ chèn những dòng
`(activity_id, completed_on)` còn thiếu và giữ nguyên lịch sử hiện có. Bản thân
`seed-self-care-demo.ps1` không tạo tài khoản nào.

Kế hoạch Stress nhận đầy đủ lịch sử của tuần trước và tiến độ tuần hiện tại nhiều nhất
mà số ngày đã trôi qua cho phép. Với mỗi hoạt động chỉ được hoàn thành một lần mỗi ngày,
các mục tiêu 5 ngày của kế hoạch này không thể đạt 100% trước thứ Sáu. Kế hoạch Sleep
nhắm tới khoảng 65% tiến độ hằng tuần, bị giới hạn bởi số ngày đã trôi qua; vào đầu tuần,
tỷ lệ phần trăm có thể thấp hơn. Ngày tháng dùng múi giờ UTC để khớp với đồng hồ của
Emotion Service.

Bộ dữ liệu bao gồm các tài khoản người dùng/quản trị. Các seeder và migration của ứng dụng
cung cấp dữ liệu bài đánh giá, tri thức AI, thông báo, bookmark, nhật ký cảm xúc và kết
quả chỉ số sức khỏe, cùng với các tài liệu tri thức AI.
