# Mô hình dự báo sức khỏe tổng quát (wellness) LifeSnaps

## Quy ước khi chạy (runtime contract)

`POST /api/ai/wellness-forecasts` nhận `lifesnaps-features-v1`: đúng 42
tên đặc trưng (feature) theo thứ tự và 42 giá trị. Giá trị bị thiếu là JSON `null`; runtime
Java chuyển nó thành IEEE `NaN` để bộ điền khuyết (imputer) được xuất bên trong mỗi pipeline ONNX
có thể xử lý. JSON `NaN` được cố ý không chấp nhận vì nó
không phải JSON hợp lệ.

Khi khởi động, runtime kiểm tra phiên bản mô hình, thứ tự đặc trưng chính xác
và SHA-256 của ONNX trong từng file metadata trước khi mở session. Ba artifact ước lượng
số phút ngủ, số bước chân và nhịp tim lúc nghỉ của ngày hôm sau. Đầu ra được giới hạn trong
các khoảng hiển thị hợp lý về mặt sinh lý. Đây là các dự báo sức khỏe tổng quát từ thiết bị đeo tiêu dùng,
không phải chẩn đoán; giấc ngủ và số bước chỉ mang tính tham khảo vì sai số trên tập kiểm tra giữ lại (held-out)
vẫn còn đáng kể.

## Request

```json
{
  "featureVersion": "lifesnaps-features-v1",
  "featureNames": ["hr_mean", "... exact remaining order from metadata ..."],
  "features": [70.0, null, "... exactly 42 values ..."]
}
```

Lấy body này từ `GET /api/v1/health-metrics/wellness-features`; client
phải truyền `featureVersion`, `featureNames` và `features` mà không thay đổi thứ tự.

## Response

```json
{
  "success": true,
  "message": "Next-day wellness indicators forecast",
  "data": {
    "sleepMinutesNextDay": 410,
    "stepsNextDay": 7200,
    "restingHeartRateNextDay": 68.0,
    "modelVersion": "lifesnaps-v1",
    "clinicalDiagnosis": false,
    "usageNotice": "Consumer-wearable wellness forecast; not a clinical diagnosis. Sleep and steps are estimates only."
  }
}
```

Việc điều phối trực tiếp giữa các dịch vụ (service-to-service) vẫn được hoãn lại cho đến khi định danh dịch vụ
được xác định. Hiện tại, một client đã xác thực gọi endpoint đặc trưng rồi
truyền nguyên vẹn các trường theo quy ước của nó tới endpoint dự báo thông qua Gateway.
