# Chính sách tính điểm và benchmark cho bài đánh giá

## Quyết định

- PHQ-9, GAD-7 và WHO-5 là các bài đánh giá công khai được hỗ trợ.
- PSS-10 chỉ được hỗ trợ để theo dõi theo thời gian (longitudinal tracking); MindCare không gán nhãn mức độ nghiêm trọng lâm sàng.
- DASS-21 ở trạng thái `REVIEW_REQUIRED`: bị ẩn khỏi các lượt đọc công khai, không thể nộp bài và không thể được công bố qua admin API.
- Tính điểm, diễn giải và rủi ro là các khái niệm tách biệt. Một mức độ nghiêm trọng (severity band) không bao giờ tự nó tạo ra cảnh báo rủi ro.
- Câu 9 của PHQ-9 là một tín hiệu rủi ro tường minh, có phiên bản. Quy trình xử lý rủi ro sử dụng tín hiệu đó thay vì suy ra rủi ro từ tổng điểm.
- Các kết quả hiện có được giữ nguyên. Các trường chính sách và điểm chuẩn hóa mới cho phép null và các bản ghi lịch sử không được tính lại.

## Chính sách tất định

| Công cụ | Điểm | Diễn giải |
|---|---|---|
| PHQ-9 | Tổng 9 câu trả lời, mỗi câu 0..3 | 0..4 tối thiểu, 5..9 nhẹ, 10..14 trung bình, 15..19 trung bình-nặng, 20..27 nặng |
| GAD-7 | Tổng 7 câu trả lời, mỗi câu 0..3 | 0..4 tối thiểu, 5..9 nhẹ, 10..14 trung bình, 15..21 nặng |
| WHO-5 | Tổng thô 0..25; điểm chuẩn hóa = điểm thô x 4 | Dưới 50: mức hạnh phúc thấp; ngược lại: mức hạnh phúc đầy đủ |
| PSS-10 | Đảo điểm các câu 4, 5, 7 và 8, rồi cộng tổng | `TRACKING_ONLY`; không có nhãn mức độ nghiêm trọng |

API lưu lại key/version của chính sách tính điểm và key/version của chính sách benchmark đã dùng cho mỗi kết quả mới. AI có thể giải thích một kết quả tất định, nhưng không được tính toán hoặc ghi đè kết quả đó.

## Nguồn

- PHQ-9: Kroenke, Spitzer & Williams (2001), DOI `10.1046/j.1525-1497.2001.016009606.x`.
- GAD-7: Spitzer et al. (2006), DOI `10.1001/archinte.166.10.1092`.
- WHO-5: Ấn phẩm chính thức năm 2024 của WHO, `https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01`.
- PSS: Hướng dẫn tính điểm của Đại học Carnegie Mellon, `https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/html/pssscoring.html`.
- DASS: UNSW DASS FAQ. Tính năng diễn giải công khai tự động vẫn bị tắt trong khi chờ rà soát quản trị (governance review).

## Cơ sở dữ liệu

Migration `V6__Assessment_Benchmark_Policies.sql` tạo các bảng chính sách tính điểm và benchmark có phiên bản, seed (khởi tạo dữ liệu) các chính sách/mức đã được phê duyệt, thêm các trường truy vết vào kết quả đánh giá và lưu trữ (archive) mọi dòng DASS-21 đang ở trạng thái công bố.
