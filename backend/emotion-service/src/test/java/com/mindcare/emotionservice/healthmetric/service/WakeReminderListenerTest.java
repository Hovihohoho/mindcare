package com.mindcare.emotionservice.healthmetric.service;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.mindcare.emotionservice.healthmetric.client.WakeReminderClient;
import com.mindcare.emotionservice.healthmetric.event.HealthMetricsSynchronizedEvent;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WakeReminderListenerTest {
    @Mock private WakeReminderClient client;

    @Test
    void forwardsWakeSignalAfterCommittedHealthSync() {
        UUID userId = UUID.randomUUID();
        OffsetDateTime wokeAt = OffsetDateTime.now().minusMinutes(10);
        var signal = new HealthMetricsSynchronizedEvent.WakeSignal(
                UUID.randomUUID(), wokeAt.minusHours(7), wokeAt);
        var listener = new WakeReminderListener(client);

        listener.afterHealthMetricsCommitted(new HealthMetricsSynchronizedEvent(userId, 2, signal));

        verify(client).notifyWakeDetected(userId, signal);
    }

    @Test
    void ignoresSyncWithoutNewSleepSession() {
        UUID userId = UUID.randomUUID();
        var listener = new WakeReminderListener(client);

        listener.afterHealthMetricsCommitted(new HealthMetricsSynchronizedEvent(userId, 2));

        verify(client, never()).notifyWakeDetected(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }
}
