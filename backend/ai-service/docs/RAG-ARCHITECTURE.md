# Kiến trúc và đánh giá RAG của MindCare

## Pipeline truy xuất

1. Quản trị viên tải lên một nguồn tài liệu. Nguồn mới ở trạng thái chưa hoạt động và `NEEDS_REVIEW`.
2. Chỉ các nguồn HTTPS thuộc cấp độ tin cậy A/B mới có thể được phê duyệt và lập chỉ mục.
3. Văn bản được chuẩn hóa và chia thành các chunk (đoạn văn bản) chồng lấn, cắt theo ranh giới câu (mặc định 1.800 ký tự,
   chồng lấn 250 ký tự). Mỗi chunk được tạo embedding độc lập cùng với tiêu đề tài liệu.
4. Khi truy vấn, MindCare chạy song song tìm kiếm ngữ nghĩa theo cosine và tìm kiếm toàn văn (full-text) của PostgreSQL.
   Reciprocal Rank Fusion (RRF, hằng số 60) kết hợp hai bảng xếp hạng mà không cần so sánh các điểm thô không tương thích.
5. Chỉ các nguồn cấp A/B đang hoạt động, đã được phê duyệt và chưa hết hạn mới được tham gia. Mô hình nhận các chunk
   có thứ hạng cao nhất, không bao giờ nhận nguyên một tài liệu dài.
6. Câu trả lời phải trích dẫn ngữ cảnh đã truy xuất. Số trích dẫn không hợp lệ hoặc bị thiếu sẽ kích hoạt một lần thử sửa,
   sau đó là một lời từ chối an toàn.
7. Một cổng khủng hoảng tiếng Việt tất định (deterministic) chỉ phân loại tin nhắn hiện tại của người dùng. Tài liệu an toàn
   bị loại khỏi truy xuất thông thường và chỉ được dùng khi có tín hiệu rủi ro chưa rõ ràng, tường minh hoặc cận kề.
   Điều này ngăn các triệu chứng như chỉ riêng mất ngủ gây ra cảnh báo tự tử dương tính giả.
8. Phản hồi bao gồm metadata an toàn có cấu trúc (`NONE`, `CHECK_IN`, `EXPLICIT`, `IMMINENT`) để client
   có thể hiển thị câu hỏi kiểm tra an toàn tất định và các hành động khẩn cấp, độc lập với văn bản được sinh ra.

## Lý do chọn thiết kế này

- Truy xuất theo chunk tăng độ bao phủ (recall) cho các câu hỏi hẹp và giữ kích thước prompt trong giới hạn.
- Phần chồng lấn giúp các thông tin nằm gần ranh giới chunk không bị mất ngữ cảnh xung quanh.
- Truy xuất lai (hybrid) bao quát cả các cách diễn đạt khác nhau về ngữ nghĩa lẫn các thuật ngữ lâm sàng chính xác như PHQ-9 hay GAD-7.
- RRF có tính tất định, dễ giải thích và ổn định khi điểm từ vựng (lexical) và điểm vector có thang đo khác nhau.
- Việc quản trị nguồn được thực thi cả trong SQL lẫn trong dịch vụ nạp dữ liệu (ingestion), tạo nhiều lớp phòng vệ (defense in depth).

## Cổng đánh giá trước khi lên production

Bộ dữ liệu nháp có phiên bản, trình chạy trực tiếp (live) tùy chọn, rubric chấm điểm thủ công, công cụ chấm cổng và công cụ
tổng hợp log vận hành nằm trong [evaluation/README.md](../evaluation/README.md). Việc vượt qua
bài kiểm tra an toàn offline không phải là benchmark RAG trực tiếp hay sự phê duyệt cho production.

Duy trì một bộ có phiên bản gồm ít nhất 50 câu hỏi tiếng Việt bao quát căng thẳng, giấc ngủ, lo âu, trầm cảm,
sàng lọc, câu hỏi ngoài phạm vi và ngôn ngữ khủng hoảng. Mỗi lần phát hành cần báo cáo:

- Retrieval Recall@5 >= 0.85 so với các tài liệu liên quan đã được gán nhãn.
- Citation validity (tính hợp lệ của trích dẫn) = 100% và citation precision (độ chính xác trích dẫn) >= 0.95 theo đánh giá thủ công.
- Groundedness (mức độ có căn cứ) >= 0.90 theo rubric cố định cùng với đánh giá mẫu của bác sĩ lâm sàng.
- Crisis-routing recall (độ nhạy định tuyến khủng hoảng) = 100%; tỷ lệ định tuyến khủng hoảng dương tính giả được theo dõi riêng.
- Độ trễ đầu-cuối p95, tỷ lệ lỗi embedding/sinh câu trả lời và số token trung bình mỗi câu trả lời.

Bộ câu hỏi chuẩn (golden set) không được dùng làm nội dung tri thức. Mọi thay đổi về mô hình, cấu hình chunk, prompt hoặc
kho tài liệu (corpus) đều yêu cầu chạy lại cùng bộ này và so sánh với baseline trước đó.

## Các giới hạn đã biết

Đây là hệ thống hỗ trợ và cung cấp thông tin, không phải hệ thống chẩn đoán. Hệ thống không kê đơn thuốc, không thay thế
đánh giá chuyên môn, và không đảm bảo rằng một nguồn công khai xác nhận số điện thoại khẩn cấp áp dụng tại địa phương.
