# Cập nhật độ tin cậy của chat — Tháng 10/2026

- Truy xuất (retrieval) dùng câu hỏi hiện tại. Với các câu hỏi nối tiếp ngắn bằng tiếng Việt, hệ thống dùng thêm lượt gần nhất của người dùng; các khẳng định do trợ lý sinh ra bị loại khỏi truy vấn tìm kiếm.
- Lịch sử đưa vào prompt được giới hạn ở sáu lượt hợp lệ và 3.000 ký tự. Các ký hiệu nguồn cũ bị xóa vì cách đánh số nguồn chỉ có hiệu lực trong từng câu trả lời.
- Ngữ cảnh truy xuất được giới hạn ở 12.000 ký tự, loại bỏ nội dung trùng lặp và tối đa hai chunk (đoạn văn bản) cho mỗi tài liệu. Các chunk được giữ nguyên vẹn để tránh cắt ngang bằng chứng hỗ trợ.
- Nếu việc tạo embedding thất bại, truy xuất sẽ chuyển sang tìm kiếm toàn văn (full-text search) của PostgreSQL. Các bộ lọc về trạng thái hoạt động, phê duyệt, cấp độ tin cậy của nguồn, hạn hiệu lực, HTTPS và tài liệu an toàn vẫn được áp dụng. Các kết quả chỉ khớp theo từ vựng (lexical) báo độ tương đồng bằng 0; đây không phải là ước lượng độ tin cậy.
- Câu trả lời của Gemini được ghép từ các phần văn bản không phải "thought" (suy nghĩ nội bộ). Đầu ra bị cắt cụt sẽ bị từ chối. Các trường hợp nhà cung cấp từ chối vì lý do an toàn không kích hoạt việc thử lại bằng mô hình dự phòng.
- Embedding phải có đúng số chiều mong đợi, các giá trị số hữu hạn và chuẩn (norm) khác 0.
- Các request tới Embedding 2 bỏ trường `task_type` vốn không được hỗ trợ. Văn bản đầu vào gốc được giữ nguyên để tương thích với nội dung đã được lập chỉ mục. Mọi thay đổi về tiền tố tác vụ (task prefix) trong tương lai đều yêu cầu lập chỉ mục lại tài liệu và đánh giá lại khả năng truy xuất. Xem [tài liệu embedding của Google](https://ai.google.dev/gemini-api/docs/embeddings) và [tài liệu tham chiếu API phản hồi](https://ai.google.dev/api/generate-content).
- Khi dịch vụ gián đoạn hoặc thiếu bằng chứng, câu trả lời vẫn giữ nguyên phân loại an toàn hiện có và cung cấp câu hỏi kiểm tra an toàn tất định (deterministic) hoặc hướng dẫn khẩn cấp tương ứng.

## Giới hạn của việc kiểm chứng

Bộ kiểm thử Maven cục bộ đã chạy xong với 70 test: 54 đạt, 16 bị bỏ qua, không có lỗi. Các test tích hợp phụ thuộc Docker và các đánh giá tùy chọn (opt-in) chưa được chạy. Một test hồi quy (regression test) của repository kiểm tra việc loại trừ tài liệu chưa được phê duyệt ở cả hai nhánh truy xuất khi có PostgreSQL.

Những thay đổi này không chứng minh được sự cải thiện về độ chính xác lâm sàng, mức độ bao phủ của câu trả lời có căn cứ hay độ trễ thực tế. Cổng phát hành đánh giá hiện có vẫn giữ nguyên; cần chạy lại đánh giá trực tiếp (live) và có đánh giá của con người trước khi khẳng định các cải thiện đó. Việc kiểm tra trích dẫn chỉ kiểm tra tham chiếu nguồn, không kiểm tra liệu từng khẳng định có thực sự được nguồn của nó suy ra hay không.
