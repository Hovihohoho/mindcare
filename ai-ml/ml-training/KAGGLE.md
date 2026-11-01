# Huấn luyện stress PMData trên Kaggle

Notebook `kaggle/train_pmdata_kaggle.ipynb` chạy lại script PMData hiện tại trên Kaggle. Nó giữ nguyên tiền xử lý, đánh giá leave-one-participant-out, chọn mô hình và kiểm tra dự đoán ONNX; chỉ đổi nơi đọc dữ liệu và ghi kết quả. Các mô hình scikit-learn hiện tại dùng CPU, nên không cần bật GPU.

## Chuẩn bị

1. Add the extracted PMData dataset to the notebook via Add Input. Keep the participant structure, including `p01/fitbit/` and `p01/pmsys/wellness.csv`. The notebook finds the dataset automatically.
2. Check data usage and sharing rights before uploading; use a private dataset where appropriate.
3. Upload `kaggle/train_pmdata_kaggle.ipynb` to Kaggle and run its cells. Alternatively, paste `kaggle/train_pmdata_paste.py` into a code cell after installing the dependencies from the notebook's first code cell. No separate code dataset is needed.
4. Enable Internet if packages need to be installed. If Internet is unavailable, provide compatible dependencies in the environment.

## Lấy và sử dụng kết quả

Sau khi chạy thành công, tải `mindcare-pmdata.zip` từ Output; lưu một phiên bản notebook để giữ kết quả nếu cần. File nén gồm `models/stress-classifier-v3.onnx`, file Joblib, metadata và các báo cáo `metrics-v3.json`/`metrics.json`. Xem báo cáo và kiểm tra `onnxParityPassed` trước khi sử dụng. Script kiểm tra nhãn ONNX khớp Python trên tối đa 16 mẫu đầu, không thay thế việc đánh giá trên dữ liệu thực tế.

Để thử trong dự án, sao chép các artifact cần thiết về `ai-ml/ml-training/models/` và báo cáo về `ai-ml/ml-training/reports/`. Đường dẫn cấu hình mô hình được mô tả trong `backend/ai-service/docs/STRESS-MODEL.md`. Việc thay file mô hình có thể ảnh hưởng dự đoán của service; hãy đánh giá kết quả trước khi thay bản đang chạy. Phiên bản thư viện có thể thay đổi giữa các lần cài và ảnh hưởng khả năng tái lập; lưu phiên bản môi trường cùng kết quả nếu cần so sánh.
