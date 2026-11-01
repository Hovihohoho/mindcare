package com.mindcare.emotionservice.shared.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class MaxCodePointsValidator implements ConstraintValidator<MaxCodePoints, CharSequence> {

    private int maximum;

    @Override
    // Lấy giới hạn độ dài từ annotation.
    public void initialize(MaxCodePoints constraintAnnotation) {
        maximum = constraintAnnotation.value();
    }

    @Override
    // Kiểm tra số Unicode code point không vượt quá giới hạn.
    public boolean isValid(CharSequence value, ConstraintValidatorContext context) {
        if (value == null) {
            return true;
        }
        String text = value.toString();
        return text.codePointCount(0, text.length()) <= maximum;
    }
}
