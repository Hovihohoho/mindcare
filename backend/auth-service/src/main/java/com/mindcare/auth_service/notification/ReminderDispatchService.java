package com.mindcare.auth_service.notification;

import com.mindcare.auth_service.dto.NotificationDtos;
import com.mindcare.auth_service.entity.Notification;
import com.mindcare.auth_service.entity.ReminderPreference;
import com.mindcare.auth_service.repository.NotificationRepository;
import com.mindcare.auth_service.repository.ReminderPreferenceRepository;
import jakarta.transaction.Transactional;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ReminderDispatchService {
    private final ReminderPreferenceRepository reminders;
    private final NotificationRepository notifications;
    private final NotificationSocketHub socketHub;
    private final ExpoPushSender pushSender;
    private final ReminderCompletionClient completionClient;

    // Kiá»ƒm tra lá»i nháº¯c Ä‘Ã£ Ä‘áº¿n háº¡n trÆ°á»›c khi gá»­i.
    @Transactional
    public Outcome dispatchIfDue(UUID userId, String reminderType, Instant now) {
        var reminder = reminders.findByUserIdAndReminderTypeForUpdate(userId, reminderType).orElse(null);
        if (reminder == null || !reminder.isDue(now)) return Outcome.NOT_DUE;
        return dispatch(reminder, now);
    }

    // Kiá»ƒm tra tráº¡ng thÃ¡i, táº¡o lá»i nháº¯c vÃ  gá»­i qua WebSocket cÃ¹ng push.
    @Transactional
    public Outcome dispatch(ReminderPreference reminder, Instant now) {
        var localDate = now.atZone(ZoneId.of(reminder.getTimezone())).toLocalDate();
        boolean checkIn = "DAILY_CHECK_IN".equals(reminder.getReminderType());
        var status = completionClient.status(reminder.getUserId(), reminder.getTimezone());
        boolean completed = status != null
                && (checkIn ? status.checkedInToday() : status.selfCareCompletedToday());
        if (completed) {
            reminder.markSent(localDate);
            reminders.save(reminder);
            return Outcome.SKIPPED_COMPLETED;
        }

        UUID sourceEventId = sourceEventId(reminder, localDate.toString());
        if (notifications.existsBySourceEventIdAndUserId(sourceEventId, reminder.getUserId())) {
            reminder.markSent(localDate);
            reminders.save(reminder);
            return Outcome.ALREADY_SENT;
        }

        boolean wellbeingPrompt = false;
        Notification item = notifications.save(Notification.create(
                reminder.getUserId(), sourceEventId,
                wellbeingPrompt ? "MORNING_WELLBEING_PROMPT" : reminder.getReminderType(),
                title(checkIn, wellbeingPrompt), message(checkIn, wellbeingPrompt),
                checkIn ? "/emotion" : "/care-plan"));
        reminder.markSent(localDate);
        reminders.save(reminder);
        socketHub.publish(item.getUserId(), NotificationDtos.Item.from(item));
        pushSender.send(item.getUserId(), item.getTitle(), item.getMessage(), item.getActionUrl(), item.getType());
        return Outcome.SENT;
    }

    // Chá»n tiÃªu Ä‘á» theo loáº¡i lá»i nháº¯c.
    private String title(boolean checkIn, boolean wellbeingPrompt) {
        if (wellbeingPrompt) return "M\u1ed9t l\u1eddi h\u1ecfi th\u0103m cho h\u00f4m nay";
        return checkIn ? "M\u1ed9t ph\u00fat cho c\u1ea3m x\u00fac h\u00f4m nay"
                : "M\u1ed9t ho\u1ea1t \u0111\u1ed9ng nh\u1ecf cho ch\u00ednh m\u00ecnh";
    }

    // Chá»n ná»™i dung theo loáº¡i lá»i nháº¯c.
    private String message(boolean checkIn, boolean wellbeingPrompt) {
        if (wellbeingPrompt) {
            return "D\u1eef li\u1ec7u h\u00f4m qua g\u1ee3i \u00fd b\u1ea1n c\u00f3 th\u1ec3 d\u00e0nh m\u1ed9t ch\u00fat th\u1eddi gian cho b\u1ea3n th\u00e2n. "
                    + "H\u00f4m nay b\u1ea1n c\u1ea3m th\u1ea5y th\u1ebf n\u00e0o? N\u1ebfu mu\u1ed1n, h\u00e3y chia s\u1ebb v\u00e0 ghi l\u1ea1i nh\u1eadt k\u00fd c\u1ea3m x\u00fac nh\u00e9.";
        }
        return checkIn ? "B\u1ea1n \u0111ang c\u1ea3m th\u1ea5y th\u1ebf n\u00e0o? H\u00e3y ghi nh\u1eadn khi b\u1ea1n th\u1ea5y ph\u00f9 h\u1ee3p."
                : "K\u1ebf ho\u1ea1ch t\u1ef1 ch\u0103m s\u00f3c c\u1ee7a b\u1ea1n v\u1eabn \u0111ang ch\u1edd. Kh\u00f4ng sao n\u1ebfu h\u00f4m nay b\u1ea1n ch\u1ec9 l\u00e0m m\u1ed9t b\u01b0\u1edbc nh\u1ecf.";
    }

    // Táº¡o ID á»•n Ä‘á»‹nh theo lá»i nháº¯c vÃ  ngÃ y Ä‘á»ƒ trÃ¡nh gá»­i trÃ¹ng.
    private UUID sourceEventId(ReminderPreference reminder, String localDate) {
        String key = reminder.getId() + ":" + localDate;
        return UUID.nameUUIDFromBytes(key.getBytes(StandardCharsets.UTF_8));
    }

    public enum Outcome {
        SENT,
        SKIPPED_COMPLETED,
        ALREADY_SENT,
        NOT_DUE
    }
}
