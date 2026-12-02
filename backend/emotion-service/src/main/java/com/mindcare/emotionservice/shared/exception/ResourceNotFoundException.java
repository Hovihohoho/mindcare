package com.mindcare.emotionservice.shared.exception;

public class ResourceNotFoundException extends BusinessException {

    // Khởi tạo lỗi không tìm thấy tài nguyên.
    public ResourceNotFoundException(String resourceName) {
        super("RESOURCE_NOT_FOUND", resourceName + " was not found");
    }
}
