# Đặc tả bằng chứng cho bài đánh giá

## Điều kiện công bố

Một bài đánh giá chỉ được công bố khi cả ba registry (sổ đăng ký) đều hỗ trợ mã của nó:

1. định nghĩa cấu trúc và thang trả lời;
2. chính sách tính điểm có phiên bản;
3. metadata (siêu dữ liệu) bằng chứng có thể truy vết.

Các response tóm tắt và chi tiết công khai của bài đánh giá cung cấp đơn vị phát hành, tiêu đề nguồn,
URL nguồn, năm công bố, phiên bản công cụ, giấy phép, phiên bản quy tắc tính điểm,
mục đích và giới hạn. Web client hiển thị nguồn trước khi người dùng bắt đầu.

## WHO-5

- Nguồn chính: Tổ chức Y tế Thế giới, *The World Health
  Organization-Five Well-Being Index (WHO-5)*, 2024.
- URL: https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01
- Giấy phép: CC BY-NC-SA 3.0 IGO.
- Cấu trúc: năm phát biểu về hai tuần vừa qua, mỗi phát biểu được chấm 0..5;
  tổng điểm thô 0..25, điểm càng cao thể hiện mức hạnh phúc (well-being) càng tốt.

Ứng dụng không tạo ra nhiều mức độ nghiêm trọng không có căn cứ cho WHO-5.
Ngưỡng hỗ trợ hiện tại tách điểm thô 0..12 khỏi 13..25 và luôn
nêu rõ kết quả là thông tin tự đánh giá/hỗ trợ, không phải chẩn đoán.
Mọi thay đổi về ngưỡng hoặc cách diễn đạt trong tương lai đều cần một phiên bản quy tắc tính điểm mới,
rà soát nguồn và kiểm thử hồi quy (regression test).
