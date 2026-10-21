# Huấn luyện mô hình offline

Thư mục này huấn luyện mô hình stress cảm nhận (perceived stress) nội bộ của MindCare từ PMData. Dữ liệu
thô nằm trong `../training/` và được cố ý loại khỏi Git.

Chạy sau khi đã cài Python 3.11 trở lên:

```powershell
cd ai-ml/ml-training
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python .\src\train_pmdata.py
```

Script này:

1. Đọc Fitbit JSON theo dạng luồng (stream) thay vì nạp toàn bộ các file lớn vào bộ nhớ.
2. Xây dựng các feature của ngày hôm trước về nhịp tim, số bước, giấc ngủ, nhịp tim lúc nghỉ và xu hướng 3/7 ngày.
3. So sánh logistic regression, random forest và extra trees bằng
   đánh giá leave-one-participant-out (để riêng từng người tham gia khi kiểm tra).
4. Giữ nguyên điểm stress PMSys từ 1 đến 5 theo định nghĩa của bài báo. Các giá trị nằm ngoài
   thang đo đã được mô tả đó bị loại bỏ và được đếm trong báo cáo.
5. Xuất pipeline được chọn sang Joblib và ONNX, sau đó kiểm tra rằng Python
   và ONNX dự đoán ra cùng nhãn.

Các file sinh ra được giữ cục bộ trong `models/` và `reports/`. Lần chạy v3 hiện tại
đã chọn random forest từ 1.680 mẫu của 16 người tham gia. Với đánh giá
leave-one-participant-out, độ chính xác đúng tuyệt đối điểm số là 0.4018, macro F1 là 0.2155,
sai số tuyệt đối trung bình (MAE) là 0.7054 và tỉ lệ dự đoán lệch không quá một điểm là 0.8970.
Điểm 1 và 5 hiếm gặp và chưa được nhận diện một cách đáng tin cậy. Đây là ước lượng
một điểm sức khỏe thể thao chủ quan, không phải chẩn đoán lâm sàng.

Để so sánh cách căn chỉnh thời gian hiện tại (Model A) với cách gán giấc ngủ buổi sáng
cho ngày hoạt động trước đó (Model B), chạy:

```powershell
cd ai-ml/ml-training
.\.venv\Scripts\python.exe .\src\compare_pmdata_temporal_alignment.py
```

Phép so sánh dùng cùng 1.680 mẫu khảo sát và cùng giao thức
leave-one-participant-out. Model B dùng số bước, nhịp tim và nhịp tim lúc nghỉ
từ ngày D-1, cộng thêm giấc ngủ chính kết thúc vào ngày D chỉ khi `endTime` của nó không
muộn hơn thời điểm khảo sát stress. Mô hình này được xuất thành `stress-classifier-v4.onnx`
mà không thay thế mô hình v3 đang hoạt động. Kết quả chi tiết được ghi vào
`reports/pmdata-temporal-comparison.json`.

Cơ sở khoa học: bài báo PMData định nghĩa mệt mỏi, chất lượng giấc ngủ, đau nhức cơ,
stress và tâm trạng trên thang 1-5; 3 là bình thường, 1-2 là dưới mức bình thường và 4-5 là
trên mức bình thường: https://doi.org/10.1145/3339825.3394926

## Tiền xử lý LifeSnaps

Đặt các file CSV LifeSnaps đã giải nén vào:

```text
../training/lifesnaps/raw/csv_rais_anonymized/
```

Sau đó chạy:

```powershell
cd ai-ml/ml-training
.\.venv\Scripts\python.exe .\src\prepare_lifesnaps.py
```

Script giữ nguyên các file thô và tạo các file CSV đầu ra cục bộ, bị Git bỏ qua,
trong `data/lifesnaps/`. Script loại bỏ các giá trị vật lý không hợp lệ, chuyển thời lượng
ngủ Fitbit từ mili giây sang phút, gộp các khóa theo giờ bị trùng lặp,
thêm các feature lịch sử 3/7 ngày, tạo các target của ngày hôm sau về giấc ngủ/số bước/nhịp tim lúc nghỉ,
và chia dữ liệu tất định theo tỉ lệ 70/15/15 ở cấp người tham gia. Một báo cáo
chất lượng được ghi vào `reports/lifesnaps-preprocessing.json`.

Nguồn dữ liệu và bài báo LifeSnaps: https://doi.org/10.5281/zenodo.6826682 và
https://doi.org/10.1038/s41597-022-01764-x

Sau khi xem lại báo cáo tiền xử lý, huấn luyện ba mô hình hồi quy cho ngày hôm sau
bằng lệnh:

```powershell
cd ai-ml/ml-training
.\.venv\Scripts\python.exe .\src\train_lifesnaps.py
```

Với mỗi target, script huấn luyện so sánh các baseline ngây thơ (naive baseline) dùng trung vị, giá trị ngày hiện tại và
7 ngày với ridge regression, random forest và extra trees. Script chọn
ứng viên ML có MAE trên tập validation thấp nhất, huấn luyện lại (refit) trên tập train cộng
validation, đánh giá một lần duy nhất trên nhóm người tham gia test chưa từng được dùng, xuất các artifact Joblib và
ONNX, rồi kiểm tra tính tương đương của dự đoán giữa Python/ONNX. Kết quả được ghi
vào `reports/lifesnaps-metrics.json`; file `metrics.json` của PMData được giữ nguyên.

Kết quả test hiện tại của v1 trên nhóm người tham gia được giữ lại (held-out) là:

| Target ngày hôm sau | Mô hình được chọn | MAE | R2 | Trong ngưỡng sai số |
| --- | --- | ---: | ---: | ---: |
| Số phút ngủ | Random forest | 62.03 min | 0.2447 | 58.41% trong phạm vi 60 phút |
| Số bước | Ridge | 3.299 bước | 0.1462 | 42.14% trong phạm vi 2.000 bước |
| Nhịp tim lúc nghỉ | Random forest | 0.98 bpm | 0.9681 | 99.51% trong phạm vi 5 bpm |

Cả ba mô hình đều tốt hơn baseline ngây thơ tương ứng tốt nhất xét theo MAE trên tập test. Dự đoán giấc ngủ và
số bước vẫn còn tương đối bất định và nên được trình bày như dự báo sức khỏe tổng quát (wellness forecast),
không phải kết luận lâm sàng. Hiệu năng dự đoán nhịp tim lúc nghỉ tốt hơn nhiều, nhưng
vẫn cần được kiểm chứng trên người dùng MindCare trước khi đưa vào production.
