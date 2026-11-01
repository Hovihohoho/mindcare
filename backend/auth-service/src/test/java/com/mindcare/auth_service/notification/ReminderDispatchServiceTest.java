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
    void wakeAndFixedSchedulerShareDailyDispatchWithoutSingleDayStressPrompt() {
        UUID userId = UUID.randomUUID();
        var reminder = ReminderPreference.create(userId, "DAILY_CHECK_IN");
        reminder.update(true, LocalTime.of(9, 0), "Asia/Ho_Chi_Minh", true);
        var now = ZonedDateTime.of(2026, 10, 6, 7, 15, 0, 0,
                ZoneId.of("Asia/Ho_Chi_Minh")).toInstant();
        when(completionClient.status(userId, "Asia/Ho_Chi_Minh"))
                .thenReturn(new ReminderCompletionClient.Status(false, false, false, 0, 0, null));
        when(notifications.existsBySourceEventIdAndUserId(any(), any())).thenReturn(false);
        when(notifications.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        var outcome = service.dispatch(reminder, now);

        assertThat(outcome).isEqualTo(ReminderDispatchService.Outcome.SENT);
        assertThat(reminder.getLastSentLocalDate()).isEqualTo(LocalDate.of(2026, 10, 6));
        verify(pushSender).send(userId, "M\u1ed9t ph\u00fat cho c\u1ea3m x\u00fac h\u00f4m nay",
                "B\u1ea1n \u0111ang c\u1ea3m th\u1ea5y th\u1ebf n\u00e0o? H\u00e3y ghi nh\u1eadn khi b\u1ea1n th\u1ea5y ph\u00f9 h\u1ee3p.",
                "/emotion", "DAILY_CHECK_IN");
        verify(socketHub).publish(any(), any());
        verify(reminders).save(reminder);
        verify(notifications).save(any(Notification.class));
    }
}
