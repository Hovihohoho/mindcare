# Thiết kế — MindCare Mobile

Một design system (hệ thống thiết kế) đã được chốt cố định cho ứng dụng mobile MindCare
dành cho người dùng cuối. Mọi thay đổi về giao diện phải giữ nguyên các route, hợp đồng
dữ liệu (data contract), cũng như hành vi xác thực, bài đánh giá, AI và Health Connect
hiện có.

## Phong cách

Hiện đại – tối giản, mang giọng điệu biên tập như một cuốn sổ ghi chép cá nhân: tươi
sáng, tạo cảm giác yên tâm và gần gũi, không mang cảm giác lâm sàng hay giống một sản
phẩm AI SaaS.

## Nhóm cấu trúc tổng thể

- Trang ứng dụng: Native Content Flow (luồng nội dung native) — trang → section → nội dung → hành động.
- Luồng tập trung: Long Document (tài liệu dài) — tiến độ → câu hỏi gợi mở → phản hồi → hành động.
- Trang nội dung: Index-First (ưu tiên mục lục) — các dòng gọn gàng được ngăn cách bằng đường kẻ.

## Theme (chủ đề màu)

- `--color-paper`: oklch(98% 0.014 155)
- `--color-paper-2`: oklch(99.8% 0.006 90)
- `--color-ink`: oklch(28% 0.022 150)
- `--color-ink-2`: oklch(50% 0.018 150)
- `--color-rule`: oklch(90% 0.025 145)
- `--color-accent`: oklch(52% 0.075 150)
- `--color-accent-ink`: oklch(100% 0 0)
- `--color-focus`: oklch(43% 0.13 250)

## Typography (kiểu chữ)

- Tiêu đề hiển thị (display): Be Vietnam Pro, độ đậm 600, kiểu thường.
- Nội dung (body): Be Vietnam Pro, độ đậm 400–500.
- Tiêu đề trang: 30px; tiêu đề section: 20px; nội dung: 15px.
- Hạn chế dùng chữ đậm và không bao giờ in nghiêng tiêu đề.

## Khoảng cách

Thang 4 điểm: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40. Lề trang (gutter) là 20px, nhịp
khoảng cách giữa các section là 28–32px, và vùng chạm (touch target) tối thiểu 44px.

## Chuyển động

- Phản hồi khi nhấn dùng độ mờ (opacity) và dịch chuyển tối đa 1px.
- Không dùng hiệu ứng xuất hiện mang tính trang trí.
- Thiết lập giảm chuyển động (reduced-motion) của hệ thống được ưu tiên.

## Quan điểm về vi tương tác (microinteraction)

- Thành công diễn ra lặng lẽ, kèm trạng thái hiển thị ngay tại chỗ (inline).
- Lỗi được hiển thị gần hành động liên quan và cho phép thử lại.
- Các trạng thái focus, đã chọn, vô hiệu hóa và đang tải luôn được thể hiện rõ ràng.

## Giọng điệu CTA (nút kêu gọi hành động)

- Chính: màu xanh lá phục hồi dạng đặc, bo góc 12px, nội dung ngắn gọn bắt đầu bằng động từ.
- Phụ: nền trắng hoặc trong suốt với một đường viền nhẹ.

## Quy định riêng cho từng trang

- Trang ứng dụng không dùng phần trang trí bổ sung (enrichment); chức năng là thứ dẫn dắt trang.
- Đổ bóng (shadow) chỉ dành cho độ nổi của modal và bottom sheet.
- Card chỉ được dùng cho vùng nhập liệu có giới hạn hoặc nội dung cần làm nổi bật.
- Route trang chủ nhật ký có thể dùng `#edf8fc` làm nền trang (canvas) cùng các bề mặt
  chức năng màu trắng. Trang này giữ một hành động tiếp theo duy nhất phía trên các lối tắt.
- Ưu tiên bề mặt phẳng, đường kẻ mảnh (hairline) và độ tương phản tự nhiên thay vì card
  và đổ bóng. Một card phải bao quanh một vùng nhập liệu, thông điệp an toàn hoặc hành động
  không thể hoàn tác.

## Những gì các trang BẮT BUỘC dùng chung

- Màu nhấn xanh lá phục hồi, nền màu bạc hà nhạt và trắng ấm.
- Typography Be Vietnam Pro.
- Lề trang 20px, header gọn gàng và đường phân cách nhẹ nhàng.
- Thanh điều hướng dưới cùng của hệ thống màu trắng với một đường kẻ mảnh ở cạnh trên.

## Những gì các trang ĐƯỢC PHÉP khác nhau

- Màn hình chat có thể ghim cố định ô soạn tin (composer), trong khi các màn hình danh sách cuộn tự nhiên.
- Luồng tập trung của bài đánh giá có thể dùng các lựa chọn trả lời được đóng khung.
- Màu ngữ nghĩa (semantic color) chỉ được xuất hiện cho dữ liệu sức khỏe, cảm xúc và trạng thái.

## Xuất design token

Bản export CSS chuẩn nằm trong `tokens.css`; React Native sử dụng các giá trị tương ứng
từ `src/theme/tokens.ts`.
