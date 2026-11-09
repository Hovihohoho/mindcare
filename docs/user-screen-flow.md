# Sơ đồ luồng màn hình người dùng MindCare

```mermaid
flowchart TD
    home(["Trang chủ"])
    register["Đăng ký tài khoản"]
    verify["Xác thực email"]
    login["Đăng nhập"]
    forgot["Quên mật khẩu"]
    reset["Đặt lại mật khẩu"]
    valid{"Đăng nhập hợp lệ?"}
    denied["Thông báo lỗi"]
    userHome["Không gian người dùng"]
    logout["Đăng xuất"]

    home --> register
    home --> login
    register --> verify --> login
    forgot --> reset --> login
    login --> valid
    valid -->|"Không"| denied
    denied --> login
    valid -->|"Có và ROLE_USER"| userHome

    userHome --> progress["Tiến trình"]
    userHome --> assessments["Đánh giá tâm lý"]
    userHome --> emotion["Nhật ký cảm xúc"]
    userHome --> health["Dữ liệu sức khỏe"]
    userHome --> aiChat["Trò chuyện AI"]
    userHome --> selfCare["Tự chăm sóc"]
    userHome --> carePlan["Kế hoạch chăm sóc"]
    userHome --> bookmarks["Bài viết đã lưu"]
    userHome --> profile["Hồ sơ cá nhân"]
    userHome --> settings["Cài đặt"]
    userHome --> notifications["Thông báo"]
    userHome --> logout

    assessments --> assessmentLibrary["Thư viện bài đánh giá"]
    assessments --> assessmentProcess["Trả lời câu hỏi"]
    assessmentProcess --> assessmentResult["Kết quả và mức rủi ro"]

    emotion --> emotionHistory["Lịch sử và xu hướng cảm xúc"]
    health --> healthTrend["Theo dõi chỉ số sức khỏe"]
    selfCare --> selfCareDetail["Chi tiết bài tự chăm sóc"]
    selfCareDetail --> bookmarks
    notifications --> notificationAction["Mở hành động liên quan"]
    logout --> login

    style valid fill:#FFECBD,stroke:#FFC943
    style denied fill:#FFCDC2,stroke:#FF7556
    style userHome fill:#CDF4D3,stroke:#66D575
    style assessments fill:#C2E5FF,stroke:#3DADFF
    style emotion fill:#C2E5FF,stroke:#3DADFF
    style health fill:#C2E5FF,stroke:#3DADFF
    style aiChat fill:#C2E5FF,stroke:#3DADFF
    style selfCare fill:#C2E5FF,stroke:#3DADFF
    style carePlan fill:#DCCCFF,stroke:#874FFF
```

Kế hoạch chăm sóc có thể được người dùng mở từ menu không gian người dùng.
