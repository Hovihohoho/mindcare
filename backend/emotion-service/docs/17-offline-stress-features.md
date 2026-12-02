# Đặc tả feature cho mô hình stress offline

Trạng thái: đã chấp nhận

## Quyết định

`backend/emotion-service` là nơi chuẩn (canonical) sinh ra các feature (đặc trưng) sức khỏe cho mô hình
stress PMData offline. Client yêu cầu vector feature từ
`GET /api/v1/health-metrics/stress-features`, sau đó truyền nguyên vẹn cả `featureVersion`
và `features` tới `POST /api/ai/stress-predictions`.

Đặc tả feature (feature contract) hiện tại là `pmdata-features-v2` với 25 giá trị có thứ tự. Các giá trị
Health Connect bị thiếu được giữ là JSON `null`; bước điền khuyết bằng trung vị (median imputation) phía mô hình
sẽ xử lý chúng. Model v3 dự đoán điểm stress chủ quan PMData/PMSys theo định nghĩa của bài báo,
từ 1 đến 5: 3 là bình thường, 1-2 là dưới mức bình thường và 4-5 là trên mức bình thường.
Không được mô tả kết quả này như một chẩn đoán lâm sàng.

## Lý do

Giữ việc tổng hợp dữ liệu trong một thành phần server duy nhất giúp tránh việc Android, iOS và các
client tương lai cài đặt khác nhau về cửa sổ ngày, cách tính giấc ngủ, thứ tự feature
hoặc cách xử lý giá trị thiếu. Việc kiểm tra phiên bản trong `backend/ai-service`
ngăn một vector được tạo bởi công thức không tương thích đi tới mô hình.

## Việc tiếp theo

Việc điều phối trực tiếp giữa các service (service-to-service) vẫn được hoãn lại cho đến khi quyết định về
định danh service và phân quyền của repository được giải quyết. Trong thời gian đó,
client đã xác thực sẽ thực hiện hai lời gọi API.
