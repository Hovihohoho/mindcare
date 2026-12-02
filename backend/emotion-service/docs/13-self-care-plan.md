# Kế hoạch tự chăm sóc

## Phạm vi nghiệp vụ

Kế hoạch tự chăm sóc giúp người dùng chọn một mục tiêu nhỏ, thực hiện các hoạt động hằng ngày và theo dõi
tiến độ trong tuần. Đây là công cụ xây dựng thói quen, không phải chẩn đoán hoặc kế hoạch điều trị.

Mỗi người dùng có tối đa hai kế hoạch `ACTIVE`; cùng một template không thể được áp dụng hai lần đồng thời.
API chuẩn là `/api/v1/self-care-plans`. Mỗi hoạt động chỉ có một completion mỗi ngày; người dùng chỉ được
cập nhật completion trong tuần hiện tại, tính từ thứ Hai.

## API đã triển khai

- `GET /api/v1/self-care-plans`: lấy các kế hoạch và tiến độ tuần.
- `GET /api/v1/self-care-plans/templates`: lấy các form cố định có version và nguồn hướng dẫn thực hiện.
- `GET /api/v1/self-care-plans/recommendations`: đề xuất template ngủ/vận động từ benchmark 7 ngày; các lý do cùng template được gộp, không tự áp dụng.
- `POST /api/v1/self-care-plans/templates/{templateCode}:apply`: áp dụng nguyên form đã duyệt.
- `PATCH /api/v1/self-care-plans/{planId}/status`: tạm dừng hoặc tiếp tục kế hoạch.
- `POST /api/v1/self-care-plans/{planId}/activities/{activityId}/completions`: đánh dấu hoàn thành.
- `DELETE /api/v1/self-care-plans/{planId}/activities/{activityId}/completions/{date}`: bỏ đánh dấu.

`/api/v1/self-care-plan/**` là route tương thích ngược, sẽ bị loại bỏ ở major version kế tiếp; client mới không được tích hợp route này.

Các endpoint chỉ dành cho `ROLE_USER`; chủ sở hữu luôn lấy từ SecurityContext.

## Dữ liệu V7

V7 bổ sung `self_care_plans`, `self_care_activities` và `self_care_completions` trong `emotion_schema`.
Mỗi user có một plan; activity code và thứ tự là duy nhất trong plan; completion là duy nhất theo
`(activity_id, completed_on)`. `user_id` là tham chiếu ngoài, không có foreign key xuyên service.

## Quyết định

- Dữ liệu thuộc Emotion Service và PostgreSQL là nguồn sự thật duy nhất.
- Mục tiêu là enum đóng: giảm căng thẳng, cải thiện giấc ngủ, quản lý lo âu và xây dựng cân bằng.
- Không lưu chẩn đoán, phác đồ hoặc cam kết hiệu quả y khoa trong kế hoạch.
- Client không được tự tạo hoặc sửa task. `PUT` cũ chỉ còn được chấp nhận khi payload khớp tuyệt đối một template trong registry.

## Catalog cố định v1

| Template | Mục tiêu | Nguồn nội dung và hướng dẫn |
|---|---|---|
| `STRESS_WHO_V1` | Giảm căng thẳng | WHO, *Doing What Matters in Times of Stress* |
| `ANXIETY_WHO_V1` | Hỗ trợ quản lý lo âu | WHO, *Doing What Matters in Times of Stress* |
| `SLEEP_WELLNESS_V1` | Hỗ trợ giấc ngủ | AASM Patient Guide và VA CBT-i Coach |
| `LOW_ACTIVITY_MACTIVE_V1` | Tăng vận động bằng đi bộ | WHO/ITU mActive implementation handbook |

Plan giấc ngủ chỉ dùng phần theo dõi/thói quen/thư giãn; không tự triển khai sleep restriction hoặc tuyên bố là CBT-I điều trị. Plan vận động bắt đầu bằng đi bộ 10 phút, theo dõi hằng ngày và tăng dần theo khả năng.
