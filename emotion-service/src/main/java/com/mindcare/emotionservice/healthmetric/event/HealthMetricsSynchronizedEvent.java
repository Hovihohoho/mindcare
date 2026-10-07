package com.mindcare.emotionservice.healthmetric.event;

import java.time.OffsetDateTime;
import java.util.UUID;

public record HealthMetricsSynchronizedEvent(UUID userId, int changedMetricCount, WakeSignal wakeSignal) {
    public HealthMetricsSynchronizedEvent(UUID userId, int changedMetricCount) {
        this(userId, changedMetricCount, null);
    }

    public record WakeSignal(UUID eventId, OffsetDateTime sleepStartedAt, OffsetDateTime wokeAt) {}
}
