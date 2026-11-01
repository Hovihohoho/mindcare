package com.mindcare.emotionservice.shared.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Documented
@Constraint(validatedBy = MaxCodePointsValidator.class)
@Target({
        ElementType.FIELD,
        ElementType.METHOD,
        ElementType.PARAMETER,
        ElementType.ANNOTATION_TYPE,
        ElementType.TYPE_USE,
        ElementType.RECORD_COMPONENT
})
@Retention(RetentionPolicy.RUNTIME)
public @interface MaxCodePoints {

    // Khai báo thông báo lỗi mặc định.
    String message() default "must not exceed {value} Unicode code points";

    // Khai báo các nhóm kiểm tra áp dụng.
    Class<?>[] groups() default {};

    // Khai báo payload cho ràng buộc kiểm tra.
    Class<? extends Payload>[] payload() default {};

    // Khai báo số Unicode code point tối đa.
    int value();
}
