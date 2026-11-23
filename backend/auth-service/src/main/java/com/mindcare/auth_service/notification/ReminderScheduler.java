package com.mindcare.auth_service.notification;

import com.mindcare.auth_service.entity.Notification;
import com.mindcare.auth_service.repository.NotificationRepository;
import com.mindcare.auth_service.repository.ReminderPreferenceRepository;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ReminderScheduler {
    private final ReminderPreferenceRepository reminders; private final NotificationRepository notifications;
    private final NotificationDeliveryService delivery; private final ReminderCompletionClient completionClient;
    private final org.springframework.transaction.support.TransactionTemplate transactions;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;
    // Mỗi phút kiểm tra lời nhắc đến hạn, tạo thông báo và đưa vào hàng đợi gửi.
    @Scheduled(cron = "0 * * * * *")
    public void sendDueReminders() {
        Instant now = Instant.now();
        for (var reminder : reminders.findByEnabledTrue()) {
            if (!reminder.isDue(now)) continue;
            ReminderCompletionClient.Status status;
            try { status = completionClient.status(reminder.getUserId(), reminder.getTimezone()); }
            catch (RuntimeException unavailable) { continue; }
            transactions.executeWithoutResult(transaction -> {
            Boolean locked = jdbc.queryForObject("SELECT pg_try_advisory_xact_lock(hashtextextended(?, 0))", Boolean.class, "reminder:" + reminder.getId());
            if (!Boolean.TRUE.equals(locked)) return;
            var current = reminders.findById(reminder.getId()).orElse(null);
            if (current == null || !current.isDue(now)) return;
            String type = current.getReminderType();
            if (type.equals("STRESS_WEEKLY_SUMMARY")
                    && now.atZone(ZoneId.of(current.getTimezone())).getDayOfWeek() != java.time.DayOfWeek.MONDAY) return;
            if (type.equals("STRESS_THREE_DAY") && !status.threeDayStressPromptRecommended()) return;
            if (type.equals("STRESS_WEEKLY_SUMMARY") && status.weeklyObservedDays() == 0) return;
            boolean checkIn = type.equals("DAILY_CHECK_IN");
            if ((checkIn && status.checkedInToday()) || (type.equals("SELF_CARE") && status.selfCareCompletedToday())) return;
            current.markSent(now.atZone(ZoneId.of(current.getTimezone())).toLocalDate());
            Notification item = notifications.save(Notification.create(current.getUserId(), UUIDForReminder.of(current, now), type,
                    title(type), message(type, status), type.equals("SELF_CARE") ? "/care-plan" : "/emotion"));
            delivery.enqueue(item, true);
            });
        }
    }

    // Chọn tiêu đề theo loại lời nhắc.
    private String title(String type) {
        return switch (type) {
            case "STRESS_THREE_DAY" -> "Một lời hỏi thăm cho hôm nay";
            case "STRESS_WEEKLY_SUMMARY" -> "Tổng kết stress tuần qua";
            case "DAILY_CHECK_IN" -> "Một phút cho cảm xúc hôm nay";
            default -> "Một hoạt động nhỏ cho chính mình";
        };
    }

    private String message(String type, ReminderCompletionClient.Status status) {
        return switch (type) {
            case "STRESS_THREE_DAY" -> "Ba ngày dữ liệu gần đây có tín hiệu cần được quan tâm. Hôm nay bạn cảm thấy thế nào?";
            case "STRESS_WEEKLY_SUMMARY" -> "Tuần qua có dữ liệu trong " + status.weeklyObservedDays()
                    + " ngày, " + status.weeklyHighStressDays() + " ngày có tín hiệu stress cao. Hãy xem lại cảm nhận của bạn.";
            case "DAILY_CHECK_IN" -> "Bạn đang cảm thấy thế nào? Hãy ghi nhận khi bạn thấy phù hợp.";
            default -> "Kế hoạch tự chăm sóc của bạn vẫn đang chờ. Không sao nếu hôm nay bạn chỉ làm một bước nhỏ.";
        };
    }

    private static final class UUIDForReminder {
        // Tạo ID ổn định theo lời nhắc và ngày theo múi giờ của người dùng.
        static UUID of(com.mindcare.auth_service.entity.ReminderPreference value, Instant now) {
            String key = value.getId() + ":" + now.atZone(ZoneId.of(value.getTimezone())).toLocalDate();
            return UUID.nameUUIDFromBytes(key.getBytes(StandardCharsets.UTF_8));
        }
    }
}
