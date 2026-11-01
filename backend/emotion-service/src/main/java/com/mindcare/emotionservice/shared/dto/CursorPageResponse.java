package com.mindcare.emotionservice.shared.dto;

import java.util.List;

public record CursorPageResponse<T>(
        List<T> items,
        String nextCursor,
        boolean hasMore
) {
    // Tạo bản sao không thể thay đổi của danh sách kết quả.
    public CursorPageResponse {
        items = List.copyOf(items);
    }
}
