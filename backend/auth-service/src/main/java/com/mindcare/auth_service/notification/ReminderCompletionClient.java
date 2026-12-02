package com.mindcare.auth_service.notification;

import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
@RequiredArgsConstructor
public class ReminderCompletionClient {
    private final RestClient.Builder builder;
    @Value("${app.emotion-service-url:http://localhost:8083}") private String baseUrl;
    @Value("${app.internal-secret}") private String secret;

    // Lấy trạng thái check-in, tự chăm sóc và gợi ý hỏi thăm từ emotion-service.
    public Status status(UUID userId, String timezone) {
        var response = builder.build().get()
                .uri(baseUrl + "/api/v1/internal/reminder-status/{userId}?timezone={timezone}", userId, timezone)
                .header("X-Internal-Secret", secret)
                .retrieve().body(Status.class);
        if (response == null) throw new IllegalStateException("Reminder completion status unavailable");
        return response;
    }

    // Kiểm tra người dùng đã hoàn thành hoạt động tương ứng với loại nhắc chưa.
    public boolean completed(UUID userId, String type, String timezone) {
        var response = status(userId, timezone);
        return response != null && (type.equals("DAILY_CHECK_IN")
                ? response.checkedInToday() : response.selfCareCompletedToday());
    }

    public record Status(boolean checkedInToday, boolean selfCareCompletedToday, boolean threeDayStressPromptRecommended, int weeklyObservedDays, int weeklyHighStressDays, Integer weeklyAverageStressScore) {}
}
