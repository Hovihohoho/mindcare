package com.mindcare.emotionservice.healthmetric.client;

import com.mindcare.emotionservice.healthmetric.event.HealthMetricsSynchronizedEvent;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class WakeReminderClient {
    private final RestClient restClient;
    private final String internalSecret;

    public WakeReminderClient(
            @Value("${app.auth-service-url:http://localhost:8081}") String authServiceUrl,
            @Value("${app.internal-secret}") String internalSecret
    ) {
        this.restClient = RestClient.builder().baseUrl(authServiceUrl).build();
        this.internalSecret = internalSecret;
    }

    public void notifyWakeDetected(UUID userId, HealthMetricsSynchronizedEvent.WakeSignal signal) {
        restClient.post()
                .uri("/api/auth/internal/reminders/wake-detected")
                .header("X-Internal-Secret", internalSecret)
                .body(new WakeDetectedRequest(
                        userId, signal.eventId(), signal.sleepStartedAt(), signal.wokeAt()))
                .retrieve()
                .toBodilessEntity();
    }

    private record WakeDetectedRequest(
            UUID userId,
            UUID eventId,
            java.time.OffsetDateTime sleepStartedAt,
            java.time.OffsetDateTime wokeAt
    ) {}
}
