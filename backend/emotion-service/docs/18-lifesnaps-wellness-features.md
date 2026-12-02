# Đặc tả feature sức khỏe tổng quát LifeSnaps

Trạng thái: đã triển khai dưới tên `lifesnaps-features-v1`.

`GET /api/v1/health-metrics/wellness-features` là nơi chuẩn (canonical) sinh ra
42 đầu vào có thứ tự được dùng bởi ba pipeline ONNX của LifeSnaps. Ngày mặc định
là hôm qua theo múi giờ `Asia/Ho_Chi_Minh`; bên gọi có thể truyền một múi giờ IANA và một
ngày không nằm trong tương lai.

## Ánh xạ từ Health Connect

| Trường LifeSnaps | Nguồn trong MindCare | Đơn vị / quy tắc chuẩn |
| --- | --- | --- |
| `hr_mean` | Các mẫu `HEART_RATE` | bpm, trung bình theo ngày |
| `hr_std/min/max/hour_count` | Các mẫu `HEART_RATE` | các mẫu trước tiên được gộp thành giá trị trung bình theo từng giờ địa phương |
| `resting_hr` | `HEART_RATE` với `measurementContext=RESTING` | bpm, trung bình theo ngày |
| `steps_total` | `STEP_COUNT` | số lượng, tổng theo ngày |
| `calories_total` | `TOTAL_CALORIES_BURNED` khi đã được đồng bộ | kcal, tổng theo ngày |
| `distance_total` | `DISTANCE` khi đã được đồng bộ | mét, tổng theo ngày |
| `active_minutes` | `EXERCISE_SESSION` | số phút của phiên, tổng theo ngày |
| `sleep_minutes` | Các giai đoạn ngủ của `SLEEP_SESSION`, nếu không có thì dùng thời lượng phiên; phương án dự phòng `SLEEP_HOURS` | phút |
| `sleep_duration_minutes` | `SLEEP_SESSION` dài nhất | phút |
| `sleep_awake_minutes` | các giai đoạn thức giấc trong giấc ngủ | phút |
| `sleep_efficiency` | thời gian ngủ/thời lượng phiên | phần trăm |

Hiện tại Health Connect không cung cấp giá trị theo ngày tương thích cho
`lightly_active_minutes`, `moderately_active_minutes`, `very_active_minutes` hoặc
`sedentary_minutes` trong MindCare, vì vậy các giá trị đó được giữ là JSON `null`. Các
giá trị không có sẵn khác cũng được giữ là `null`; không tự tạo ra giá trị 0.

Với tám nguồn xu hướng (trend) của LifeSnaps, cửa sổ 3 ngày gồm ngày của feature
và hai ngày lịch trước đó, với ít nhất hai giá trị có sẵn. Cửa sổ
7 ngày gồm ngày của feature và sáu ngày trước đó, với ít nhất
ba giá trị. `delta_7d = current - mean_7d`. Các quy tắc này tái hiện cách xây dựng feature bằng
`rolling("3D")` và `rolling("7D")` của pandas được dùng trong
`prepare_lifesnaps.py`.

Response là đặc tả dữ liệu đầu vào cho mô hình và không phải là một đánh giá
lâm sàng. Client truyền nguyên vẹn phiên bản, tên và giá trị của nó tới AI Service.
