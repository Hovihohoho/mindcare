# Đặc tả 6 use case chính – Hệ thống MindCare

| STT | Use case | Actor chính | Sơ đồ Activity |
|---|---|---|---|
| UC01 | Đăng ký tài khoản | Người dùng | Hình 3.1 |
| UC02 | Ghi nhật ký cảm xúc | Người dùng | Hình 3.2 |
| UC03 | Thực hiện đánh giá tâm lý | Người dùng | Hình 3.3 |
| UC04 | Trò chuyện với trợ lý AI | Người dùng | Hình 3.4 |
| UC05 | Đồng bộ dữ liệu sức khỏe & dự đoán mức độ căng thẳng | Người dùng | Hình 3.5 |
| UC06 | Tải lên & duyệt tài liệu tri thức AI | Quản trị viên | Hình 3.6 |

Sơ đồ Activity tương ứng nằm trong tệp `activity-usecase-chinh.drawio` (mỗi use case một trang).

---

## UC01. Đăng ký tài khoản

**Mô tả sơ lược:** Use case cho phép khách truy cập tạo tài khoản MindCare bằng họ tên, email và mật khẩu. Sau khi đăng ký, hệ thống gửi mã OTP gồm 6 chữ số đến email. Tài khoản ở trạng thái "Chưa xác thực" và không thể đăng nhập cho tới khi người dùng nhập đúng mã OTP còn hiệu lực.

**Actor:**
- Actor chính: Người dùng (khách chưa có tài khoản).
- Actor phụ: Dịch vụ Email (SMTP).

**Tiền điều kiện (Preconditions):**
- Người dùng chưa đăng nhập và chưa có tài khoản với email sẽ đăng ký.
- Dịch vụ gửi email (SMTP) của hệ thống đang hoạt động.
- Kết nối mạng ổn định.

**Hậu điều kiện (Postconditions):**
- Đăng ký thành công: tài khoản được lưu với vai trò `ROLE_USER`, trạng thái "Chưa xác thực email"; một mã OTP có hiệu lực 30 phút được gửi tới email.
- Xác thực thành công: tài khoản chuyển sang "Đã xác thực", người dùng được chuyển đến trang Đăng nhập và có thể đăng nhập.
- Nếu không gửi được email, tài khoản không được lưu.

**Luồng sự kiện chính (Main Flow)**

*Bảng 3.1 Đặc tả use case Đăng ký tài khoản*

| Bước | Hành động của Actor: Người dùng | Phản hồi của hệ thống |
|---|---|---|
| 1 | Truy cập trang Đăng ký | Hiển thị form đăng ký gồm: Họ và tên, Email, Mật khẩu, Xác nhận mật khẩu |
| 2 | Nhập thông tin và nhấn "Tạo tài khoản" | Kiểm tra tính hợp lệ của dữ liệu:<br>- Họ tên không để trống (tối thiểu 2 ký tự)<br>- Email đúng định dạng<br>- Mật khẩu dài 8–72 ký tự, có ít nhất một chữ cái và một chữ số<br>- Xác nhận mật khẩu khớp với mật khẩu |
| 3 | | Kiểm tra email chưa được sử dụng; lưu tài khoản (chưa xác thực), sinh mã OTP 6 chữ số có hiệu lực 30 phút và gửi qua email |
| 4 | | Chuyển đến trang Xác thực email, hiển thị "Nhập mã gồm 6 chữ số đã gửi đến {email}" |
| 5 | Mở email, nhập mã OTP và nhấn "Xác thực" | Kiểm tra mã: đúng 6 chữ số, khớp với mã đã gửi, chưa sử dụng và còn hạn |
| 6 | | Kích hoạt tài khoản (đã xác thực email) và chuyển đến trang Đăng nhập |

**Luồng thay thế (Alternative Flow)**

| Bước | Mô tả | Xử lý của hệ thống |
|---|---|---|
| 5a | Người dùng không nhận được mã, nhấn "Gửi lại mã" | Hủy mã cũ, sinh mã OTP mới và gửi lại; hiển thị "Mã xác thực mới đã được gửi. Vui lòng kiểm tra cả thư rác." |

**Luồng ngoại lệ (Exception Flow)**

| Bước | Mô tả ngoại lệ | Xử lý của hệ thống |
|---|---|---|
| 2.1 | Dữ liệu nhập không hợp lệ (để trống, sai định dạng email, mật khẩu yếu, xác nhận không khớp) | Hiển thị lỗi validation tại trường tương ứng, ví dụ "Mật khẩu cần có ít nhất một chữ số", "Mật khẩu không khớp"; yêu cầu nhập lại |
| 3.1 | Email đã được đăng ký | Hiển thị "Email đã được sử dụng" |
| 3.2 | Không gửi được email (lỗi SMTP) | Không lưu tài khoản; hiển thị "Không thể gửi email. Vui lòng kiểm tra cấu hình SMTP hoặc mật khẩu ứng dụng Gmail" |
| 3.3 | Đăng ký quá 5 lần/giờ từ cùng một địa chỉ IP | Hiển thị "Bạn thao tác quá nhanh. Vui lòng thử lại sau." |
| 5.1 | Mã OTP sai | Hiển thị "Mã xác thực không hợp lệ", cho phép nhập lại |
| 5.2 | Mã OTP đã quá 30 phút | Hiển thị "Mã xác thực đã hết hạn", người dùng chọn "Gửi lại mã" |
| 5.3 | Mã OTP không đủ 6 chữ số | Nút "Xác thực" bị vô hiệu hóa; phía máy chủ báo "Mã xác thực phải gồm đúng 6 chữ số" |

*Hình 3.1 Sơ đồ Activity đăng ký tài khoản*

---

## UC02. Ghi nhật ký cảm xúc

**Mô tả sơ lược:** Use case cho phép Người dùng ghi lại cảm xúc trong ngày (check-in), kèm theo mức năng lượng, mức căng thẳng, chất lượng giấc ngủ và nội dung tự do. Nhật ký được dùng để vẽ biểu đồ xu hướng cảm xúc và để hệ thống biết người dùng đã check-in trong ngày (không gửi nhắc nhở nữa).

**Actor:**
- Actor chính: Người dùng.
- Actor phụ: Không có.

**Tiền điều kiện (Preconditions):**
- Người dùng đã đăng nhập với vai trò `ROLE_USER`.
- Tài khoản đã được xác thực email.

**Hậu điều kiện (Postconditions):**
- Một bản ghi nhật ký cảm xúc mới được lưu với thời điểm tạo do máy chủ ghi nhận; một ngày có thể ghi nhiều nhật ký.
- Danh sách nhật ký gần đây và biểu đồ xu hướng 7 ngày được cập nhật.
- Nhật ký được tính là check-in trong ngày; người dùng có thể xóa nhật ký trong vòng 15 phút sau khi tạo.

**Luồng sự kiện chính (Main Flow)**

*Bảng 3.2 Đặc tả use case Ghi nhật ký cảm xúc*

| Bước | Hành động của Actor: Người dùng | Phản hồi của hệ thống |
|---|---|---|
| 1 | Truy cập trang Nhật ký cảm xúc | Hiển thị câu hỏi "Hôm nay tâm trạng của bạn như thế nào?", form nhật ký, 5 nhật ký gần nhất trong 7 ngày và biểu đồ "Xu hướng cảm xúc trong tuần" |
| 2 | Chọn một cảm xúc: Rất vui, Vui, Bình thường, Buồn, Căng thẳng | Bật nút "Lưu nhật ký" (nút bị vô hiệu hóa khi chưa chọn cảm xúc) |
| 3 | Nhập (không bắt buộc) mức Năng lượng, Căng thẳng, Giấc ngủ và nội dung "Viết thêm về ngày hôm nay" | |
| 4 | Nhấn "Lưu nhật ký" | Kiểm tra tính hợp lệ của dữ liệu:<br>- Cảm xúc bắt buộc và thuộc danh sách cho phép<br>- Các mức đánh giá nằm trong khoảng 1–5<br>- Nội dung tối đa 5.000 ký tự (tự động bỏ khoảng trắng thừa) |
| 5 | | Lưu nhật ký, đặt lại form, cập nhật danh sách nhật ký gần đây và biểu đồ xu hướng |

**Luồng thay thế (Alternative Flow)**

| Bước | Mô tả | Xử lý của hệ thống |
|---|---|---|
| 4a | Người dùng nhấn "Hủy" | Đặt lại form về trạng thái ban đầu, không lưu dữ liệu |
| 5a | Người dùng xóa nhật ký vừa tạo | Cho phép xóa (xóa mềm) nếu chưa quá 15 phút kể từ lúc tạo |

**Luồng ngoại lệ (Exception Flow)**

| Bước | Mô tả ngoại lệ | Xử lý của hệ thống |
|---|---|---|
| 4.1 | Dữ liệu không hợp lệ (mức đánh giá ngoài 1–5, nội dung vượt 5.000 ký tự) hoặc lỗi kết nối | Hiển thị "Không thể lưu nhật ký. Vui lòng thử lại.", giữ nguyên nội dung đã nhập |
| 5a.1 | Xóa nhật ký sau 15 phút kể từ khi tạo | Từ chối xóa và báo lỗi đã quá thời hạn 15 phút cho phép xóa |

*Hình 3.2 Sơ đồ Activity ghi nhật ký cảm xúc*

---

## UC03. Thực hiện đánh giá tâm lý

**Mô tả sơ lược:** Use case cho phép Người dùng làm một bài trắc nghiệm tâm lý chuẩn hóa đang được xuất bản (PHQ-9, GAD-7, PSS-10, WHO-5). Hệ thống tự tính điểm ở phía máy chủ, phân loại mức độ, đưa ra khuyến nghị và tự động tạo cảnh báo rủi ro nếu phát hiện dấu hiệu tự hại. Kết quả chỉ mang tính sàng lọc, không phải chẩn đoán y khoa.

**Actor:**
- Actor chính: Người dùng.
- Actor phụ: Dịch vụ thông báo (gửi cảnh báo rủi ro).

**Tiền điều kiện (Preconditions):**
- Người dùng đã đăng nhập với vai trò `ROLE_USER`.
- Bài đánh giá ở trạng thái "Đã xuất bản" (Published) và có chính sách tính điểm được phê duyệt.

**Hậu điều kiện (Postconditions):**
- Kết quả đánh giá được lưu gồm: điểm thô, điểm chuẩn hóa (WHO-5), mức độ, ảnh chụp câu trả lời, phiên bản bài và phiên bản quy tắc tính điểm, khuyến nghị và ghi chú sàng lọc.
- Nếu PHQ-9 câu 9 có điểm > 0: một cảnh báo rủi ro mức HIGH được tạo (chống trùng trong 24 giờ) và được gửi thông báo cho người dùng.
- Kết quả xuất hiện trong lịch sử đánh giá; chỉ chủ sở hữu được xem.

**Luồng sự kiện chính (Main Flow)**

*Bảng 3.3 Đặc tả use case Thực hiện đánh giá tâm lý*

| Bước | Hành động của Actor: Người dùng | Phản hồi của hệ thống |
|---|---|---|
| 1 | Truy cập Thư viện bài đánh giá | Hiển thị danh sách bài đánh giá đã xuất bản kèm mô tả và nguồn kiểm chứng |
| 2 | Chọn một bài đánh giá | Tải bộ câu hỏi theo thứ tự, hiển thị từng câu với tiến độ "Câu hỏi i / n" và thông tin nguồn (không hiển thị điểm của đáp án) |
| 3 | Chọn đáp án cho câu hỏi hiện tại và nhấn "Tiếp theo" (có thể nhấn "Quay lại") | Chỉ bật nút "Tiếp theo" khi câu hiện tại đã có đáp án |
| 4 | Tại câu cuối, nhấn "Hoàn thành" | Kiểm tra bài nộp:<br>- Phiên bản bài đúng với phiên bản đang xuất bản<br>- Mỗi câu hỏi có đúng một đáp án, không thiếu, không trùng<br>- Đáp án thuộc đúng câu hỏi |
| 5 | | Tính điểm theo thang đo (PHQ-9: 0–27, GAD-7: 0–21, WHO-5: ×4, PSS-10 có câu đảo điểm) và phân loại mức độ |
| 6 | | Kiểm tra tín hiệu nguy cơ; nếu PHQ-9 câu 9 > 0 thì tạo cảnh báo rủi ro mức HIGH |
| 7 | | Lưu kết quả và chuyển đến trang kết quả: điểm, nhãn mức độ, khuyến nghị và ghi chú "Kết quả chỉ mang tính sàng lọc và hỗ trợ, không phải chẩn đoán y khoa." |
| 8 | Xem kết quả, nhấn "Về thư viện" | |

**Luồng ngoại lệ (Exception Flow)**

| Bước | Mô tả ngoại lệ | Xử lý của hệ thống |
|---|---|---|
| 2.1 | Bài đánh giá không tồn tại hoặc chưa xuất bản | Trả về lỗi không tìm thấy bài đánh giá đã xuất bản |
| 4.1 | Bài đánh giá vừa được quản trị viên xuất bản phiên bản mới | Từ chối bài nộp (xung đột phiên bản), hiển thị "Không thể gửi bài đánh giá. Vui lòng thử lại." |
| 4.2 | Thiếu câu trả lời, trả lời trùng câu hoặc đáp án không thuộc câu hỏi | Từ chối bài nộp, hiển thị "Không thể gửi bài đánh giá. Vui lòng thử lại." |
| 4.3 | Gửi trùng (cùng mã Idempotency-Key, cùng nội dung) | Trả lại kết quả đã lưu, không tính điểm lại |
| 7.1 | Không tìm thấy kết quả (sai mã hoặc của người khác) | Hiển thị "Không tìm thấy kết quả đánh giá." |

*Hình 3.3 Sơ đồ Activity thực hiện đánh giá tâm lý*

---

## UC04. Trò chuyện với trợ lý AI

**Mô tả sơ lược:** Use case cho phép Người dùng đặt câu hỏi về sức khỏe tinh thần cho trợ lý MindCare AI. Hệ thống tìm kiếm lai (ngữ nghĩa + từ khóa, hợp nhất RRF) trong kho tri thức đã được quản trị viên kiểm duyệt, sau đó gọi mô hình ngôn ngữ để sinh câu trả lời có trích dẫn nguồn. Mỗi câu hỏi đều được kiểm tra nguy cơ khủng hoảng; khi phát hiện nguy cơ, hệ thống hiển thị thẻ an toàn và số cấp cứu 115.

**Actor:**
- Actor chính: Người dùng.
- Actor phụ: Dịch vụ AI (Google Gemini – sinh câu trả lời và embedding).

**Tiền điều kiện (Preconditions):**
- Người dùng đã đăng nhập với vai trò `ROLE_USER`.
- Tài khoản không ở trạng thái đã yêu cầu xóa dữ liệu.
- Kho tri thức có tài liệu đã được duyệt (cấp nguồn A/B, đã lập chỉ mục).

**Hậu điều kiện (Postconditions):**
- Hội thoại (tạo mới nếu chưa có, tiêu đề lấy từ 60 ký tự đầu của câu hỏi) lưu tin nhắn người dùng và câu trả lời kèm nguồn trích dẫn và mức an toàn.
- Hội thoại được lưu tối đa 365 ngày kể từ lần cập nhật cuối; người dùng có thể đổi tên hoặc xóa.
- Nếu có nguy cơ khủng hoảng: phản hồi kèm chỉ dẫn an toàn; hệ thống **không** tự động gọi cấp cứu hay thông báo cho người khác.

**Luồng sự kiện chính (Main Flow)**

*Bảng 3.4 Đặc tả use case Trò chuyện với trợ lý AI*

| Bước | Hành động của Actor: Người dùng | Phản hồi của hệ thống |
|---|---|---|
| 1 | Truy cập trang Trò chuyện với AI | Hiển thị lời chào "Chào bạn! Mình là trợ lý MindCare. Bạn muốn chia sẻ điều gì hôm nay?" và danh sách hội thoại |
| 2 | Nhập câu hỏi và nhấn Gửi | Kiểm tra yêu cầu:<br>- Câu hỏi không rỗng, tối đa 4.000 ký tự<br>- Không vượt quá 12 câu hỏi/phút<br>- Không có câu hỏi khác đang được xử lý |
| 3 | | Tạo mới hoặc mở hội thoại, lưu tin nhắn của người dùng, lấy 6 tin nhắn gần nhất làm ngữ cảnh |
| 4 | | Phân tích nguy cơ khủng hoảng của câu hỏi (Không có / Cần hỏi thăm / Rõ ràng / Khẩn cấp) |
| 5 | | Tìm kiếm lai trong kho tri thức đã duyệt (ngưỡng tương đồng 0,35), chọn tối đa 5 đoạn phù hợp |
| 6 | | Gửi ngữ cảnh đến Dịch vụ AI để sinh câu trả lời có trích dẫn dạng [Nguồn N]; kiểm tra trích dẫn hợp lệ (cho sửa lại 1 lần) |
| 7 | | Lưu câu trả lời và hiển thị kèm danh sách nguồn tham khảo |
| 8 | Đọc câu trả lời, mở nguồn tham khảo hoặc tiếp tục hỏi | |

**Luồng thay thế (Alternative Flow)**

| Bước | Mô tả | Xử lý của hệ thống |
|---|---|---|
| 4a | Câu hỏi có dấu hiệu khủng hoảng (ví dụ "muốn chết", "không muốn sống") | Đưa tài liệu an toàn vào ngữ cảnh; hiển thị thẻ "Ưu tiên an toàn ngay lúc này", nút "Gọi cấp cứu 115", "Nhờ người tin cậy ở bên" (mức Cần hỏi thăm: thẻ kiểm tra an toàn) |
| 2a | Câu chào hỏi / cảm ơn ("xin chào", "cảm ơn") | Trả lời mẫu, không tra cứu tri thức |

**Luồng ngoại lệ (Exception Flow)**

| Bước | Mô tả ngoại lệ | Xử lý của hệ thống |
|---|---|---|
| 2.1 | Câu hỏi rỗng hoặc dài quá 4.000 ký tự | Hiển thị "Câu hỏi không hợp lệ." |
| 2.2 | Gửi quá 12 câu/phút hoặc đang có câu hỏi khác xử lý | Hiển thị "Trợ lý đang xử lý yêu cầu hoặc bạn gửi quá nhanh. Vui lòng chờ một phút rồi thử lại." |
| 3.1 | Hội thoại không tồn tại hoặc không thuộc người dùng | Hiển thị "Không tìm thấy cuộc trò chuyện." |
| 5.1 | Không tìm thấy nguồn đã kiểm duyệt phù hợp | Trả lời "Mình chưa tìm thấy nguồn đã được MindCare kiểm duyệt đủ phù hợp để trả lời chính xác câu hỏi này..." |
| 6.1 | Dịch vụ AI lỗi / quá thời gian | Trả lời "Mình chưa thể tra cứu nguồn tin cậy lúc này. Bạn có thể thử lại sau." (vẫn giữ chỉ dẫn an toàn nếu có) |
| 6.2 | Câu trả lời vẫn sai trích dẫn sau khi sửa | Trả lời "Mình chưa thể tạo câu trả lời có đủ căn cứ kiểm chứng cho câu hỏi này..." |
| 6.3 | Mất kết nối đến dịch vụ trợ lý | Hiển thị "Không thể kết nối với dịch vụ trợ lý. Vui lòng thử lại sau." |

*Hình 3.4 Sơ đồ Activity trò chuyện với trợ lý AI*

---

## UC05. Đồng bộ dữ liệu sức khỏe & dự đoán mức độ căng thẳng

**Mô tả sơ lược:** Use case cho phép Người dùng (trên ứng dụng Android) kết nối MindCare với Health Connect để đồng bộ dữ liệu bước chân, giấc ngủ, nhịp tim, SpO2 và vận động. Sau khi đồng bộ, hệ thống phân tích ngưỡng sức khỏe để tạo cảnh báo, tính 25 đặc trưng và dùng mô hình AI dự đoán điểm căng thẳng (thang 1–5). Đồng bộ chạy khi người dùng nhấn kết nối/đồng bộ, khi mở lại ứng dụng (tối đa 1 lần/giờ) hoặc chạy nền (mỗi 120 phút).

**Actor:**
- Actor chính: Người dùng.
- Actor phụ: Health Connect (nguồn dữ liệu sức khỏe trên thiết bị), Mô hình AI dự đoán căng thẳng.

**Tiền điều kiện (Preconditions):**
- Người dùng đã đăng nhập với vai trò `ROLE_USER` trên ứng dụng di động Android.
- Thiết bị đã cài đặt và cập nhật Health Connect.
- Dịch vụ mô hình dự đoán căng thẳng đã được bật.

**Hậu điều kiện (Postconditions):**
- Các chỉ số sức khỏe được thêm mới hoặc cập nhật (không trùng lặp theo mã mẫu gốc); thời điểm đồng bộ cuối được ghi lại.
- Cảnh báo sức khỏe (ngủ < 7 giờ, vận động < 5.000 bước, nhịp tim nghỉ bất thường, SpO2 < 95%) được tạo và gửi thông báo nếu thỏa điều kiện.
- Kết quả dự đoán căng thẳng (điểm 1–5, mức tương đối, độ tin cậy) được lưu theo ngày và hiển thị cho người dùng.

**Luồng sự kiện chính (Main Flow)**

*Bảng 3.5 Đặc tả use case Đồng bộ dữ liệu sức khỏe & dự đoán mức độ căng thẳng*

| Bước | Hành động của Actor: Người dùng | Phản hồi của hệ thống |
|---|---|---|
| 1 | Mở màn hình Health Connect và nhấn "Kết nối" | Kiểm tra Health Connect khả dụng trên thiết bị |
| 2 | Cấp quyền đọc dữ liệu trong hộp thoại của Health Connect | Kiểm tra có ít nhất một quyền đọc; bật đồng ý đồng bộ cho nguồn Health Connect |
| 3 | | Đọc dữ liệu 7 ngày gần nhất; chuẩn hóa và loại bỏ bản ghi không hợp lệ (ví dụ bước chân ngoài 0–200.000, nhịp tim ngoài 20–250 bpm) |
| 4 | | Gửi dữ liệu theo lô (≤ 100 bản ghi/lô). Máy chủ kiểm tra:<br>- Nguồn dữ liệu đã được đồng ý<br>- Loại chỉ số, đơn vị và giá trị hợp lệ<br>- Thời điểm đo trong 30 ngày gần nhất, không ở tương lai<br>- Không trùng mã mẫu trong cùng lô<br>Sau đó thêm mới / cập nhật chỉ số |
| 5 | | Phân tích ngưỡng sức khỏe 7 ngày và gửi thông báo cảnh báo nếu có |
| 6 | | Tính 25 đặc trưng căng thẳng của ngày gần nhất; gửi đến mô hình AI dự đoán điểm stress 1–5 và lưu kết quả |
| 7 | Xem kết quả: "Đồng bộ hoàn tất", số bản ghi mới / cập nhật / không đổi, "Điểm stress X/5" và độ tin cậy | Hiển thị kèm ghi chú "Kết quả chỉ hỗ trợ tự theo dõi và không phải chẩn đoán y khoa." |

**Luồng thay thế (Alternative Flow)**

| Bước | Mô tả | Xử lý của hệ thống |
|---|---|---|
| 3a | Không có dữ liệu mới | Hiển thị "Không có dữ liệu mới" |
| 6a | Không đủ dữ liệu của ngày gần nhất để dự đoán | Bỏ qua bước dự đoán, chỉ hiển thị kết quả đồng bộ |
| 7a | Người dùng chọn "Xóa dữ liệu đã đồng bộ?" | Thu hồi đồng ý, xóa toàn bộ chỉ số của nguồn Health Connect, tắt đồng bộ nền và xóa kết quả dự đoán lưu trên máy |

**Luồng ngoại lệ (Exception Flow)**

| Bước | Mô tả ngoại lệ | Xử lý của hệ thống |
|---|---|---|
| 1.1 | Health Connect chưa cài đặt hoặc cần cập nhật | Hiển thị "Health Connect cần được cài đặt hoặc cập nhật." và liên kết đến cửa hàng ứng dụng |
| 1.2 | Thiết bị không hỗ trợ Health Connect | Hiển thị "Thiết bị này không hỗ trợ Health Connect." |
| 2.1 | Người dùng không cấp quyền nào | Hiển thị "MindCare chưa có quyền đọc dữ liệu Health Connect." |
| 3.1 | Không đọc được dữ liệu | Hiển thị "Health Connect không thể đọc dữ liệu trong khoảng đồng bộ." |
| 4.1 | Lô dữ liệu không hợp lệ (sai loại chỉ số, đơn vị, giá trị ngoài ngưỡng, thời điểm ngoài 30 ngày) | Từ chối lô, hiển thị "Không thể hoàn tất" kèm lý do |
| 6.1 | Dịch vụ dự đoán lỗi | Đồng bộ vẫn thành công; hiển thị "Không thể tạo đánh giá PMData. Hãy kiểm tra ai-service và model stress." |

*Hình 3.5 Sơ đồ Activity đồng bộ dữ liệu sức khỏe & dự đoán mức độ căng thẳng*

---

## UC06. Tải lên & duyệt tài liệu tri thức AI

**Mô tả sơ lược:** Use case cho phép Quản trị viên tải lên tài liệu chuyên môn (TXT, PDF, DOCX) kèm đường dẫn nguồn chứng minh để làm tri thức cho trợ lý AI. Tài liệu mới có trạng thái "Chưa xác nhận" và AI không sử dụng được cho tới khi Quản trị viên kiểm tra nguồn và nhấn "Cho phép AI sử dụng". Khi đó hệ thống kiểm tra nguồn thuộc danh sách uy tín (cấp A/B), chia đoạn và tạo embedding để đưa vào kho vector.

**Actor:**
- Actor chính: Quản trị viên.
- Actor phụ: Dịch vụ Embedding (Google Gemini).

**Tiền điều kiện (Preconditions):**
- Người dùng đã đăng nhập với vai trò `ROLE_ADMIN`.
- Tài liệu có nguồn công khai dùng giao thức HTTPS.
- Kết nối mạng ổn định.

**Hậu điều kiện (Postconditions):**
- Sau khi tải lên: tài liệu được lưu với nội dung đã trích xuất, trạng thái duyệt "Cần duyệt", trạng thái xử lý "Chờ duyệt", cấp nguồn "Chưa xếp hạng"; AI chưa sử dụng.
- Sau khi cho phép: tài liệu được duyệt (APPROVED), gắn cấp nguồn A/B và đơn vị phát hành, được chia đoạn 1.800 ký tự (gối đầu 250), lưu embedding và chuyển sang "Sẵn sàng" – hiển thị nhãn "Được AI sử dụng".
- Nếu tạo embedding thất bại: tài liệu ở trạng thái "Thất bại", không được AI sử dụng, hiển thị lỗi xử lý.

**Luồng sự kiện chính (Main Flow)**

*Bảng 3.6 Đặc tả use case Tải lên & duyệt tài liệu tri thức AI*

| Bước | Hành động của Actor: Quản trị viên | Phản hồi của hệ thống |
|---|---|---|
| 1 | Truy cập trang "Nguồn kiến thức của AI" | Hiển thị form tải lên và danh sách tài liệu kèm trạng thái |
| 2 | Chọn tệp, nhập tên tài liệu (không bắt buộc) và "Đường dẫn nguồn chứng minh", nhấn Tải lên | Kiểm tra tính hợp lệ:<br>- Tệp bắt buộc, không rỗng, ≤ 15MB<br>- Chỉ cho phép TXT, PDF (không mật khẩu), DOCX<br>- Nội dung chữ trích xuất được từ 20 đến 1.000.000 ký tự<br>- Đường dẫn nguồn bắt đầu bằng https:// |
| 3 | | Lưu tài liệu ở trạng thái chờ duyệt, hiển thị "Đã tải tài liệu. Hãy kiểm tra nguồn rồi cho phép AI sử dụng." |
| 4 | Nhấn "Mở nguồn chứng minh", đối chiếu nội dung tài liệu với nguồn | |
| 5 | Nhấn "Cho phép AI sử dụng" | Kiểm tra tên miền nguồn thuộc danh sách uy tín (cấp A: WHO, NIH, CDC, Bộ Y tế, NHS...; cấp B: DOI, PubMed, NCBI, JAMA) |
| 6 | | Duyệt tài liệu, ghi nhận người duyệt và thời điểm duyệt; chia đoạn và gửi đến Dịch vụ Embedding |
| 7 | | Lưu các đoạn kèm vector vào kho tri thức, đánh dấu "Sẵn sàng", hiển thị "Đã cho phép AI sử dụng tài liệu." và nhãn "Được AI sử dụng" |

**Luồng thay thế (Alternative Flow)**

| Bước | Mô tả | Xử lý của hệ thống |
|---|---|---|
| 4a | Nội dung không khớp với nguồn, Quản trị viên nhấn "Xóa" | Hỏi xác nhận "Xóa tài liệu “{tên}”?", xóa tài liệu và hiển thị "Đã xóa tài liệu." |
| 7a | Quản trị viên nhấn "Ngừng sử dụng" với tài liệu đang dùng | Chuyển tài liệu sang "Từ chối", AI không còn truy xuất; hiển thị "Đã ngừng sử dụng tài liệu." |

**Luồng ngoại lệ (Exception Flow)**

| Bước | Mô tả ngoại lệ | Xử lý của hệ thống |
|---|---|---|
| 2.1 | Chưa chọn tệp | Hiển thị "Vui lòng chọn tài liệu." |
| 2.2 | Tệp sai định dạng, rỗng, quá dung lượng, PDF có mật khẩu, không đọc được nội dung hoặc đường dẫn không phải HTTPS | Hiển thị "Không thể tải tài liệu. Tệp phải là TXT, PDF hoặc DOCX và có đường dẫn HTTPS." |
| 5.1 | Tên miền nguồn không thuộc danh sách uy tín | Hiển thị "Nguồn chưa thuộc danh sách uy tín được MindCare hỗ trợ", tài liệu giữ trạng thái chờ duyệt |
| 5.2 | Đường dẫn nguồn sai định dạng | Hiển thị "Đường dẫn nguồn không hợp lệ" |
| 6.1 | Dịch vụ Embedding lỗi | Đánh dấu tài liệu "Thất bại", hiển thị lỗi xử lý màu đỏ; Quản trị viên có thể nhấn lại "Cho phép AI sử dụng" để thử lại |

*Hình 3.6 Sơ đồ Activity tải lên & duyệt tài liệu tri thức AI*
