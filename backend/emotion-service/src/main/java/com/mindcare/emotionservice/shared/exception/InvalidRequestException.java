package com.mindcare.emotionservice.shared.exception;

public class InvalidRequestException extends BusinessException {

    // Khởi tạo lỗi yêu cầu không hợp lệ.
    public InvalidRequestException(String code, String message) {
        super(code, message);
    }
}
