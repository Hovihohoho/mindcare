package com.mindcare.emotionservice.reminder.controller;

import com.mindcare.emotionservice.stressprediction.service.StressPredictionRecordService;
import java.time.*;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

// Cung cấp trạng thái nội bộ để quyết định lời nhắc cho người dùng.
@RestController
@RequestMapping("/api/v1/internal/reminder-status")
public class InternalReminderStatusController {
    private final JdbcTemplate jdbc;
    // Secret dùng để xác thực request giữa các service.
    private final String internalSecret;
    private final StressPredictionRecordService stressPredictions;
    public InternalReminderStatusController(JdbcTemplate jdbc, StressPredictionRecordService stressPredictions,
                                            @Value("${app.internal-secret}") String internalSecret) {
        this.jdbc = jdbc; this.stressPredictions = stressPredictions; this.internalSecret = internalSecret;
    }
    // Trạng thái check-in, tự chăm sóc và gợi ý hỏi thăm buổi sáng.
    public record Status(boolean checkedInToday, boolean selfCareCompletedToday, boolean threeDayStressPromptRecommended, int weeklyObservedDays, int weeklyHighStressDays, Integer weeklyAverageStressScore) {}
    // Kiểm tra trạng thái trong ngày theo múi giờ và trả kết quả cho service gọi.
    @GetMapping("/{userId}")
    public Status status(@RequestHeader("X-Internal-Secret") String supplied, @PathVariable UUID userId, @RequestParam(defaultValue="Asia/Ho_Chi_Minh") String timezone) {
        // Chỉ chấp nhận request có secret nội bộ hợp lệ.
        if (!internalSecret.equals(supplied)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        // Xác định khoảng thời gian của ngày hiện tại theo múi giờ được yêu cầu.
        ZoneId zone; try { zone = ZoneId.of(timezone); } catch (DateTimeException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid timezone"); }
        LocalDate today = LocalDate.now(zone); OffsetDateTime from = today.atStartOfDay(zone).toOffsetDateTime(); OffsetDateTime to = today.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        // Kiểm tra người dùng đã ghi nhật ký hoặc hoàn thành hoạt động tự chăm sóc hôm nay chưa.
        Boolean checkedIn = jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM emotion_schema.emotion_journals WHERE user_id=? AND deleted_at IS NULL AND created_at>=? AND created_at<?)", Boolean.class, userId, from, to);
        Boolean selfCare = jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM emotion_schema.self_care_completions c JOIN emotion_schema.self_care_activities a ON a.id=c.activity_id JOIN emotion_schema.self_care_plans p ON p.id=a.plan_id WHERE p.user_id=? AND c.completed_on=?)", Boolean.class, userId, today);
        // Kèm gợi ý hỏi thăm dựa trên dự đoán từ dữ liệu hôm qua.
        var weekly = stressPredictions.weeklySummary(userId, today);
        return new Status(Boolean.TRUE.equals(checkedIn), Boolean.TRUE.equals(selfCare),
                stressPredictions.hasThreeConsecutiveHighDays(userId, today), weekly.observedDays(),
                weekly.highDays(), weekly.averageScore());
    }
}
