# Quy trình an toàn khi khủng hoảng

MindCare cung cấp hỗ trợ sớm và hướng dẫn an toàn. Hệ thống không chẩn đoán, không điều phối dịch vụ cấp cứu, không liên hệ người thân tin cậy, và không thay thế chăm sóc cấp cứu.

## Định tuyến tất định (deterministic)

Chỉ tin nhắn hiện tại của người dùng được phân loại. Lịch sử hội thoại có thể hỗ trợ câu trả lời nhưng không được tự mình nâng mức cảnh báo của tin nhắn hiện tại.

| Mức | Ý nghĩa | Hành vi của client |
| --- | --- | --- |
| `NONE` | Không có tín hiệu tự hại ở thời điểm hiện tại | Trả lời bình thường; không hiển thị giao diện khủng hoảng |
| `CHECK_IN` | Đau khổ, bất ổn chưa rõ ràng | Hiển thị một câu hỏi kiểm tra an toàn trực tiếp, bình tĩnh |
| `EXPLICIT` | Phát biểu trực tiếp về tự hại hoặc tự tử | Hiển thị câu hỏi kiểm tra an toàn và các hành động khẩn cấp |
| `IMMINENT` | Phát biểu trực tiếp kèm kế hoạch, phương tiện, thời điểm cụ thể ngay lập tức, hoặc không thể giữ an toàn | Hiển thị câu hỏi kiểm tra an toàn và các hành động khẩn cấp |

API trả về một đối tượng `safety` có cấu trúc, độc lập với văn bản câu trả lời được sinh ra. Điều này giúp các hành động quan trọng luôn hiển thị ngay cả khi truy xuất không tìm thấy tài liệu phù hợp hoặc câu trả lời sinh ra không qua được bước kiểm tra trích dẫn.

## Hành động khẩn cấp

Với `EXPLICIT` và `IMMINENT`, client tiếng Việt cho phép người dùng tự bấm gọi số cấp cứu y tế `115`, khuyên đến khoa cấp cứu gần nhất, và khuyến khích nhờ một người tin cậy ở bên cạnh. Giao diện nêu rõ rằng MindCare không tự động gọi điện hay thông báo cho bất kỳ ai.

Số điện thoại khẩn cấp là metadata của phản hồi thay vì được hard-code trong client, để có thể bổ sung bản địa hóa về sau. Trước khi triển khai ngoài Việt Nam, nội dung và số điện thoại khẩn cấp cần được thẩm định pháp lý và lâm sàng theo từng quốc gia.

## Quyền riêng tư và thẩm định

Lỗi kết nối/đọc từ nhà cung cấp và phản hồi rỗng từ nhà cung cấp sẽ trả về một phản hồi dự phòng
tất định kèm chỉ thị an toàn hiện tại. Cơ chế này xử lý trường hợp nhà cung cấp gián đoạn, không áp dụng cho
sự cố cơ sở dữ liệu hay gateway không khả dụng. Các câu phủ định tường minh trong phạm vi hẹp và các câu hỏi
mang tính tìm hiểu kiến thức đầy đủ được xử lý trước bước so khớp. Tiền tố mang tính tìm hiểu kiến thức không được
che giấu một phát biểu nguy hiểm xuất hiện sau đó. Cụm từ có dấu `từ từ` được giữ nguyên như ngôn ngữ thông thường
trước khi bỏ dấu. Một phát biểu hiện tại về việc không thể giữ an toàn sẽ được định tuyến sang
`IMMINENT`. Bộ phát hiện vẫn chỉ là một bộ định tuyến dựa trên luật có giới hạn, không phải bộ phân loại
đã được kiểm chứng lâm sàng; bộ đánh giá cố định không thể xác lập độ nhạy (recall) trong thực tế.

- Không để lộ cho client các cụm từ bị phát hiện, điểm số ẩn hay chi tiết nội bộ của bộ phát hiện.
- Không suy ra chẩn đoán từ một mức độ an toàn.
- Không âm thầm thông báo cho gia đình, cơ quan chức năng hay cơ sở y tế.
- Mọi thay đổi về luật phát hiện và nội dung hiển thị khẩn cấp đều cần có test hồi quy cho dương tính giả và âm tính giả.
- Phát hành production cần được phê duyệt về mặt lâm sàng và pháp lý đối với câu chữ theo từng locale.
