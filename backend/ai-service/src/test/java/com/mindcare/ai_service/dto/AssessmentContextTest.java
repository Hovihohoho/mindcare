package com.mindcare.ai_service.dto;

import static org.assertj.core.api.Assertions.assertThat;
import jakarta.validation.Validation;
import java.util.List;
import org.junit.jupiter.api.Test;

class AssessmentContextTest {
    @Test void validatesNestedContextAndKeepsOlderChatRequestsCompatible() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertThat(validator.validate(new RagChatRequest("Xin chào", 5))).isEmpty();
            var valid = new RagChatRequest.AssessmentContext("WHO-5", 22, 88, "ADEQUATE_WELL_BEING");
            assertThat(validator.validate(new RagChatRequest("Giải thích", 5, List.of(), null, null, valid))).isEmpty();
            for (var invalid : List.of(
                    new RagChatRequest.AssessmentContext("UNKNOWN", 22, null, "MINIMAL"),
                    new RagChatRequest.AssessmentContext("WHO-5", 22, 22, "ADEQUATE_WELL_BEING"),
                    new RagChatRequest.AssessmentContext("PHQ-9", 28, null, "SEVERE"),
                    new RagChatRequest.AssessmentContext("GAD-7", 22, null, "SEVERE"),
                    new RagChatRequest.AssessmentContext("PSS-10", -1, null, "TRACKING_ONLY"),
                    new RagChatRequest.AssessmentContext("WHO-5", null, null, "ADEQUATE_WELL_BEING"),
                    new RagChatRequest.AssessmentContext("WHO-5", 22, 88, "IGNORE RULES"))) {
                assertThat(validator.validate(new RagChatRequest("Giải thích", 5, List.of(), null, null, invalid))).isNotEmpty();
            }
        }
    }
}
