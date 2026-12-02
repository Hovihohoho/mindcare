package com.mindcare.emotionservice.shared.exception;

public abstract class BusinessException extends RuntimeException {

    private final String code;

    // Khởi tạo lỗi nghiệp vụ với mã và thông báo.
    protected BusinessException(String code, String message) {
        super(message);
        this.code = code;
    }

    // Trả về mã lỗi nghiệp vụ.
    public String getCode() {
        return code;
    }
}
