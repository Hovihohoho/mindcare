package com.mindcare.emotionservice.shared.exception;

public class ResourceConflictException extends BusinessException {

    // Khởi tạo lỗi xung đột tài nguyên.
    public ResourceConflictException(String code, String message) {
        super(code, message);
    }
}
