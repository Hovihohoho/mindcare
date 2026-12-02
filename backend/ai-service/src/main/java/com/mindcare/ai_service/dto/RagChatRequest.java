package com.mindcare.ai_service.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import java.util.UUID;

public record RagChatRequest(
        @NotBlank @Size(max = 4000) String question,
        @Min(1) @Max(10) Integer topK,
        @Size(max = 10) List<@Valid ConversationMessage> history,
        UUID conversationId,
        UUID requestId,
        @Valid AssessmentContext assessmentContext) {

    public RagChatRequest(String question, Integer topK, List<ConversationMessage> history,
                          UUID conversationId, UUID requestId) {
        this(question, topK, history, conversationId, requestId, null);
    }

    public RagChatRequest(String question, Integer topK, List<ConversationMessage> history, UUID conversationId) {
        this(question, topK, history, conversationId, null);
    }

    public RagChatRequest(String question, Integer topK) {
        this(question, topK, List.of(), null);
    }

    public RagChatRequest(String question, Integer topK, List<ConversationMessage> history) {
        this(question, topK, history, null);
    }

    public record ConversationMessage(
            @NotBlank @Pattern(regexp = "user|assistant") String role,
            @NotBlank @Size(max = 2000) String content) {}

    public record AssessmentContext(
            @NotBlank @Pattern(regexp = "WHO-5|PHQ-9|GAD-7|PSS-10") String code,
            @NotNull @Min(0) @Max(40) Integer totalScore,
            @Min(0) @Max(100) Integer normalizedScore,
            @NotBlank @Pattern(regexp = "MINIMAL|NORMAL|MILD|MODERATE|MODERATELY_SEVERE|SEVERE|LOW_WELL_BEING|ADEQUATE_WELL_BEING|TRACKING_ONLY") String interpretationLevel) {
        @AssertTrue(message = "Assessment score does not match its scale")
        public boolean isScoreWithinScale() {
            if (code == null || totalScore == null) return true; // Field constraints report missing values.
            return switch (code) {
                case "WHO-5" -> totalScore <= 25 && (normalizedScore == null || normalizedScore == totalScore * 4);
                case "PHQ-9" -> totalScore <= 27 && normalizedScore == null;
                case "GAD-7" -> totalScore <= 21 && normalizedScore == null;
                case "PSS-10" -> totalScore <= 40 && normalizedScore == null;
                default -> false;
            };
        }

        public int displayScore() {
            return "WHO-5".equals(code) ? totalScore * 4 : totalScore;
        }
    }
}
