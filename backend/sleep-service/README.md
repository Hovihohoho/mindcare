# Dự đoán giấc ngủ MindCare

API công khai: `POST http://localhost:8079/api/ai/sleep/predict` kèm
`Authorization: Bearer <access token>`. Gateway định tuyến tới Spring AI service
đã xác thực, service này gọi tới service Python nội bộ này ở cổng 8085.
Không cần migration cơ sở dữ liệu; request và kết quả dự đoán không được lưu trữ.

## Cài đặt artifact đã huấn luyện

Artifact Kaggle được cung cấp ghi nhận scikit-learn **1.6.1**. Hãy cài
`requirements-model.txt` cho artifact này; cập nhật phiên bản được ghim (pin) đó khi thay thế bằng
một mô hình được huấn luyện với phiên bản khác. Từ thư mục gốc của repository, chạy
`./backend/sleep-service/start.ps1` để khởi động môi trường cục bộ đã được chuẩn bị.

Sao chép file `sleep_forecast.joblib` Kaggle đáng tin cậy của bạn vào `backend/sleep-service/models/`.
Không nạp file joblib từ nguồn không đáng tin cậy: quá trình giải tuần tự hóa (deserialization) sẽ thực thi mã.
Artifact bị Git bỏ qua và không bao giờ được chấp nhận qua một endpoint tải lên.

Trong notebook Kaggle gốc, chạy `print(sklearn.__version__)`. Dùng đúng
phiên bản đó ở bên dưới. Service từ chối các phiên bản, schema feature và target không khớp.
Để triển khai có thể tái lập, hãy giữ lại cả kết quả `pip freeze` từ lúc huấn luyện; phiên bản Python,
NumPy, pandas và joblib nên khớp với môi trường huấn luyện.

### Docker (PowerShell, từ thư mục gốc của repository)

```powershell
$env:SKLEARN_VERSION = '<version printed in Kaggle>'
docker compose -f backend/sleep-service/compose.yml up --build -d
Invoke-RestMethod http://127.0.0.1:8085/health
```

### Python cục bộ (phương án thay thế, Python 3.11)

```powershell
cd backend/sleep-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt 'scikit-learn==<Kaggle version>'
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8085
```

Khởi động/khởi động lại API Gateway và AI service hiện có như bình thường. URL
suy luận (inference) mặc định là `http://127.0.0.1:8085`; ghi đè `SLEEP_INFERENCE_URL` khi dùng
mạng container riêng. Giữ cổng 8085 ở chế độ riêng tư. Khởi động lại dịch vụ suy luận sau khi thay thế mô hình.
Mô hình bị thiếu, không tương thích hoặc bị hỏng sẽ trả về HTTP 503, không bao giờ trả về dự đoán bịa đặt.

## Request

```json
{
  "date": "2016-05-06",
  "totalSteps": 10000,
  "veryActiveMinutes": 20,
  "fairlyActiveMinutes": 15,
  "lightlyActiveMinutes": 200,
  "sedentaryMinutes": 700,
  "totalMinutesAsleep": 420
}
```

`date` là ngày D theo lịch địa phương của người dùng, với các số đo hằng ngày đã chốt
có sẵn tại thời điểm dự đoán. Đầu ra `targetDate` là D+1. Số phút là tổng theo ngày dạng
số nguyên, số bước là số nguyên không âm và dữ liệu giấc ngủ bắt buộc phải có (1–1440).
Không bao giờ thay dữ liệu giấc ngủ bị thiếu bằng 0. Thứ trong tuần được suy ra ở phía server với
Monday=0, khớp với lúc huấn luyện. Tên và thứ tự của bảy feature khớp chính xác
với notebook Kaggle. Không gửi user ID hoặc thứ trong tuần tự tính thủ công.

Envelope `ApiResponse` hiện có chứa `date`, `targetDate`,
`predictedSleepMinutes` và `modelType` trong `data`. Kết quả dự đoán là số phút, không phải
chẩn đoán hay điểm chất lượng giấc ngủ. Đầu vào không hợp lệ sẽ bị từ chối; khi dịch vụ suy luận không khả dụng
sẽ trả về 503 thông qua Spring. MAE (sai số tuyệt đối trung bình) trên tập test Kaggle là 71.08 phút, đây là kết quả
đánh giá tổng hợp, không phải khoảng tin cậy cho từng cá nhân.

Ví dụ lời gọi sau khi đặt access token của bạn ở máy cục bộ:

```powershell
$body = @{
  date = '2016-05-06'; totalSteps = 10000; veryActiveMinutes = 20
  fairlyActiveMinutes = 15; lightlyActiveMinutes = 200
  sedentaryMinutes = 700; totalMinutesAsleep = 420
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:8079/api/ai/sleep/predict' -Headers @{Authorization = "Bearer $env:MINDCARE_ACCESS_TOKEN"} -ContentType 'application/json' -Body $body
```

Các bài test dùng một mô hình forest tổng hợp (synthetic) để kiểm tra hành vi phục vụ (serving), không kiểm tra độ chính xác của mô hình Kaggle.
