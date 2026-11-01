package com.mindcare.emotionservice.healthmetric.service;

import com.mindcare.emotionservice.healthmetric.client.WakeReminderClient;
import com.mindcare.emotionservice.healthmetric.event.HealthMetricsSynchronizedEvent;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class WakeReminderListener {
    private static final Logger log = LoggerFactory.getLogger(WakeReminderListener.class);
    private final WakeReminderClient client;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void afterHealthMetricsCommitted(HealthMetricsSynchronizedEvent event) {
        if (event.wakeSignal() == null) return;
        try {
            client.notifyWakeDetected(event.userId(), event.wakeSignal());
        } catch (RuntimeException exception) {
            log.warn("wake_reminder_intent_failed userId={} eventId={} error={}",
                    event.userId(), event.wakeSignal().eventId(), exception.getClass().getSimpleName());
        }
    }
}
