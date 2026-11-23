package com.mindcare.emotionservice.risk.service;

import com.mindcare.emotionservice.healthmetric.event.HealthMetricsSynchronizedEvent;
import com.mindcare.emotionservice.risk.client.NotificationIntentClient;
import com.mindcare.emotionservice.risk.dto.RiskAlertResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.scheduling.annotation.Async;

// Tự động phân tích chỉ số sức khỏe sau khi đồng bộ thành công.
@Component
@RequiredArgsConstructor
public class AutomaticHealthAlertListener {
    private static final Logger log = LoggerFactory.getLogger(AutomaticHealthAlertListener.class);

    private final RiskService riskService;
    private final NotificationIntentClient notificationIntentClient;

    // Sau khi commit, phân tích chỉ số và yêu cầu thông báo cho các cảnh báo mới.
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Async
    public void afterHealthMetricsCommitted(HealthMetricsSynchronizedEvent event) {
        try {
            for (RiskAlertResponse alert : riskService.analyzeHealthBenchmarks(event.userId())) {
                requestNotification(event, alert);
            }
        } catch (RuntimeException exception) {
            log.warn("Automatic health benchmark analysis failed after metric synchronization for userId={}",
                    event.userId(), exception);
        }
    }

    // Yêu cầu thông báo và ghi nhận trạng thái; ghi log nếu xử lý thất bại.
    private void requestNotification(HealthMetricsSynchronizedEvent event, RiskAlertResponse alert) {
        try {
            notificationIntentClient.request(event.userId(), alert);
            riskService.markAlertNotified(alert.id());
        } catch (RuntimeException exception) {
            log.warn("Health benchmark notification intent failed for alertId={} userId={}",
                    alert.id(), event.userId(), exception);
        }
    }
}
