package com.mindcare.ai_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Marks indexing jobs interrupted by a service restart as retryable failures. */
@Component
@RequiredArgsConstructor
@Slf4j
public class KnowledgeIndexRecovery {
    private final JdbcTemplate jdbc;

    @EventListener(ApplicationReadyEvent.class)
    public void recoverInterruptedJobs() {
        int recovered = jdbc.update("""
                UPDATE ai_schema.knowledge_documents
                SET is_active = FALSE,
                    processing_status = 'FAILED',
                    processing_error = 'Lập chỉ mục bị gián đoạn khi dịch vụ AI khởi động lại. Hãy thử lập chỉ mục lại.',
                    updated_at = CURRENT_TIMESTAMP
                WHERE review_status = 'APPROVED'
                  AND processing_status = 'PROCESSING'
                """);
        if (recovered > 0) {
            log.warn("Recovered {} interrupted AI document indexing job(s)", recovered);
        }
    }
}
