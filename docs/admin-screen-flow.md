# Sơ đồ luồng màn hình quản trị MindCare

```mermaid
flowchart TD
    login(["Đăng nhập"])
    forgot["Quên mật khẩu"]
    reset["Đặt lại mật khẩu"]
    valid{"Đăng nhập hợp lệ?"}
    denied["Thông báo lỗi"]
    dashboard["Trang chủ quản trị"]

    forgot --> reset --> login
    login --> valid
    valid -->|"Không"| denied
    denied --> login
    valid -->|"Có và ROLE_ADMIN"| dashboard

    dashboard --> overview["Dashboard"]
    dashboard --> users["Quản lý người dùng"]
    dashboard --> content["Nội dung tâm lý"]
    dashboard --> aiDocs["Tài liệu AI"]
    dashboard --> notices["Thông báo hệ thống"]
    dashboard --> audit["Nhật ký admin"]
    dashboard --> logout["Đăng xuất"]

    overview --> metrics["Xem tổng số và người dùng hoạt động"]

    users --> search["Tìm kiếm và phân trang"]
    users --> accountActions["Đổi vai trò, khóa hoặc mở khóa"]
    users --> removeUser["Xóa tài khoản"]

    content --> assessments["Xuất bản hoặc lưu trữ bài đánh giá"]
    content --> quickDocs["Thêm và lập chỉ mục tài liệu"]

    aiDocs --> upload["Tải TXT, PDF hoặc DOCX"]
    aiDocs --> review["Xem nguồn và nội dung"]
    aiDocs --> enable["Cho phép hoặc ngừng AI sử dụng"]
    aiDocs --> deleteDoc["Xóa tài liệu"]

    notices --> broadcast["Soạn và gửi đến tài khoản đang hoạt động"]
    logout --> login

    style valid fill:#FFECBD,stroke:#FFC943
    style denied fill:#FFCDC2,stroke:#FF7556
    style dashboard fill:#CDF4D3,stroke:#66D575
    style overview fill:#C2E5FF,stroke:#3DADFF
    style users fill:#C2E5FF,stroke:#3DADFF
    style content fill:#C2E5FF,stroke:#3DADFF
    style aiDocs fill:#C2E5FF,stroke:#3DADFF
    style notices fill:#C2E5FF,stroke:#3DADFF
    style audit fill:#D9D9D9,stroke:#B3B3B3
```

Nhật ký quản trị hiển thị các thay đổi quan trọng, như quản lý người dùng, nội dung, tài liệu AI và thông báo.
