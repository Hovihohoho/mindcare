package com.mindcare.ai_service.service;

import com.mindcare.ai_service.exception.ChatRequestException;
import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Records the explicit consent required before sensitive prompts are persisted and sent to the AI provider. */
@Service
@RequiredArgsConstructor
public class AiChatConsentService {
    public static final String POLICY_VERSION = "ai-chat-consent-v1";
    private final JdbcTemplate jdbc;

    public AiChatConsentStatus status(UUID userId) {
        return jdbc.query("SELECT policy_version, accepted_at FROM ai_schema.ai_chat_consents WHERE user_id=?",
                        (rs, row) -> new AiChatConsentStatus(
                                true, rs.getString(1), rs.getTimestamp(2).toInstant()),
                        userId)
                .stream().findFirst().orElse(new AiChatConsentStatus(false, POLICY_VERSION, null));
    }

    public AiChatConsentStatus accept(UUID userId) {
        jdbc.update("""
                INSERT INTO ai_schema.ai_chat_consents (user_id, policy_version, accepted_at)
                VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT (user_id) DO UPDATE SET policy_version=EXCLUDED.policy_version, accepted_at=EXCLUDED.accepted_at
                """, userId, POLICY_VERSION);
        return status(userId);
    }

    public void requireAccepted(UUID userId) {
        if (!status(userId).accepted()) {
            throw new ChatRequestException(HttpStatus.CONFLICT,
                    "Bạn cần đồng ý điều khoản sử dụng trợ lý AI trước khi gửi nội dung.");
        }
    }

    public record AiChatConsentStatus(boolean accepted, String policyVersion, Instant acceptedAt) {}
}
