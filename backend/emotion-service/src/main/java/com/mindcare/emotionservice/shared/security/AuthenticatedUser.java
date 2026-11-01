package com.mindcare.emotionservice.shared.security;

import java.security.Principal;
import java.util.Objects;
import java.util.UUID;

public record AuthenticatedUser(UUID userId, UserRole role) implements Principal {

    // Khởi tạo thông tin người dùng đã xác thực.
    public AuthenticatedUser {
        Objects.requireNonNull(userId, "userId must not be null");
    }

    // Khởi tạo thông tin người dùng đã xác thực.
    public AuthenticatedUser(UUID userId) {
        this(userId, null);
    }

    @Override
    // Trả về ID người dùng dưới dạng chuỗi.
    public String getName() {
        return userId.toString();
    }
}
