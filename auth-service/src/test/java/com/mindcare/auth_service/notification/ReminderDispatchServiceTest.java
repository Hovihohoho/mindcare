package com.mindcare.auth_service.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mindcare.auth_service.entity.Notification;
import com.mindcare.auth_service.entity.ReminderPreference;
import com.mindcare.auth_service.repository.NotificationRepository;
import com.mindcare.auth_service.repository.ReminderPreferenceRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReminderDispatchServiceTest {
    @Mock private ReminderPreferenceRepository reminders;
    @Mock private NotificationRepository notifications;
    @Mock private NotificationSocketHub socketHub;
    @Mock private ExpoPushSender pushSender;
    @Mock private ReminderCompletionClient completionClient;
    private ReminderDispatchService service;

    @BeforeEach
    void setUp() {
        service = new ReminderDispatchService(
                reminders, notifications, socketHub, pushSender, completionClient);
    }

    @Test
    void wakeAndFixedSchedulerShareDailyDispatchAndPersonalizedPrompt() {
        UUID userId = UUID.randomUUID();
        var reminder = ReminderPreference.create(userId, "DAILY_CHECK_IN");
        reminder.update(true, LocalTime.of(9, 0), "Asia/Ho_Chi_Minh", true);
        var now = ZonedDateTime.of(2026, 10, 6, 7, 15, 0, 0,
                ZoneId.of("Asia/Ho_Chi_Minh")).toInstant();
        when(completionClient.status(userId, "Asia/Ho_Chi_Minh"))
                .thenReturn(new ReminderCompletionClient.Status(false, false, true));
        when(notifications.existsBySourceEventIdAndUserId(any(), any())).thenReturn(false);
        when(notifications.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        var outcome = service.dispatch(reminder, now);

        assertThat(outcome).isEqualTo(ReminderDispatchService.Outcome.SENT);
        assertThat(reminder.getLastSentLocalDate()).isEqualTo(LocalDate.of(2026, 10, 6));
        verify(pushSender).send(userId, "Một lời hỏi thăm cho hôm nay",
                "Dữ liệu ba ngày gần đây có vài tín hiệu cần được quan tâm. "
                        + "Hôm nay bạn cảm thấy thế nào? Nếu muốn, hãy chia sẻ và ghi lại nhật ký cảm xúc nhé.",
                "/emotion", "MORNING_WELLBEING_PROMPT");
        verify(socketHub).publish(any(), any());
        verify(reminders).save(reminder);
        verify(notifications).save(any(Notification.class));
    }
}
