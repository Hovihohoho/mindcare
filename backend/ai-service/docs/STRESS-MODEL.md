# Mô hình căng thẳng (stress) offline

Huấn luyện mô hình PMData từ thư mục gốc của repository như mô tả trong
[hướng dẫn huấn luyện ML](../../../ai-ml/ml-training/README.md), sau đó bật suy luận (inference) cục bộ:

```powershell
$env:STRESS_MODEL_ENABLED='true'
# Run from backend/ai-service.
$env:STRESS_MODEL_PATH='..\..\ai-ml\ml-training\models\stress-classifier-v3.onnx'
mvn.cmd spring-boot:run
```

`POST /api/ai/stress-predictions` yêu cầu `ROLE_USER`, yêu cầu
`featureVersion: pmdata-features-v2`, và nhận đúng 25 giá trị theo
thứ tự bên dưới. Dùng JSON `null` khi Health Connect không cung cấp giá trị; pipeline
đã xuất sẽ thực hiện cùng phép điền khuyết bằng trung vị (median imputation) như khi huấn luyện. Cần có
ít nhất một trong 10 giá trị đầu tiên của ngày hiện tại.

Nguồn sinh dữ liệu chuẩn phía server là
`GET /api/v1/health-metrics/stress-features` trong `backend/emotion-service`. Mảng
`features` của nó có thể được truyền nguyên vẹn vào endpoint dự đoán này khi
`featureVersion` là `pmdata-features-v2`.

Trên web, trang Tiến triển có nút **Cập nhật dự đoán AI**. Nút này lấy feature
theo từng ngày còn thiếu trong 28 ngày gần nhất, chạy mô hình rồi lưu kết quả qua
`POST /api/v1/health-metrics/stress-predictions`. Ngày không có feature sức khỏe
được bỏ qua; kết quả đã lưu không bị tạo lại. Nếu dịch vụ lỗi giữa chừng, các ngày
đã lưu vẫn được giữ lại và lần thử sau tiếp tục các ngày còn thiếu.

`infrastructure/run-all.ps1` tự bật mô hình nếu có file ONNX và chưa đặt
`STRESS_MODEL_ENABLED`. Nếu chạy service riêng, cần bật biến này như ví dụ trên
và khởi động lại `ai-service`; giao diện web không tự bật được mô hình backend.

1. `hr_mean`
2. `hr_std`
3. `hr_count`
4. `steps_total`
5. `sleep_minutes`
6. `sleep_efficiency`
7. `sleep_deep_minutes`
8. `sleep_rem_minutes`
9. `sleep_awake_minutes`
10. `resting_hr`
11. `hr_mean_mean_3d`
12. `hr_mean_mean_7d`
13. `hr_mean_delta_7d`
14. `steps_total_mean_3d`
15. `steps_total_mean_7d`
16. `steps_total_delta_7d`
17. `sleep_minutes_mean_3d`
18. `sleep_minutes_mean_7d`
19. `sleep_minutes_delta_7d`
20. `sleep_efficiency_mean_3d`
21. `sleep_efficiency_mean_7d`
22. `sleep_efficiency_delta_7d`
23. `resting_hr_mean_3d`
24. `resting_hr_mean_7d`
25. `resting_hr_delta_7d`

Ví dụ body:

```json
{
  "featureVersion": "pmdata-features-v2",
  "features": [72.5, 8.1, 620, 8400, 430, 92, 75, 96, 34, 64, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
}
```

Phản hồi giữ nguyên thang đo căng thẳng của PMData/PMSys:

- `stressScore`: số nguyên từ 1 đến 5.
- `relativeLevel`: `BELOW_NORMAL` cho 1-2, `NORMAL` cho 3, và
  `ABOVE_NORMAL` cho 4-5.
- `scaleMinimum` và `scaleMaximum`: 1 và 5.
- `confidence`: xác suất gán cho điểm được dự đoán.

Ví dụ dữ liệu phản hồi:

```json
{
  "stressScore": 4,
  "relativeLevel": "ABOVE_NORMAL",
  "scaleMinimum": 1,
  "scaleMaximum": 5,
  "confidence": 0.52,
  "modelVersion": "stress-classifier-v3",
  "usageNotice": "Estimate of the PMData self-reported wellness score; not a clinical diagnosis."
}
```

Bài báo PMData định nghĩa 3 là bình thường, 1-2 là dưới mức bình thường, và 4-5 là trên
mức bình thường. Điểm số này là thước đo chủ quan về thể trạng trong thể thao (sports wellness) và không được
trình bày như một chẩn đoán y khoa. Nguồn:
https://doi.org/10.1145/3339825.3394926
