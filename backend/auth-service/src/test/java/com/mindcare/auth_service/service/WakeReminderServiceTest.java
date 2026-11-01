package com.mindcare.auth_service.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mindcare.auth_service.dto.ReminderDtos;
import com.mindcare.auth_service.entity.ReminderPreference;
import com.mindcare.auth_service.notification.ReminderDispatchService;
import com.mindcare.auth_service.repository.ReminderPreferenceRepository;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WakeReminderServiceTest {
    @Mock private ReminderPreferenceRepository reminders;
    @Mock private ReminderDispatchService dispatcher;
    private WakeReminderService service;

    @BeforeEach
    void setUp() {
        service = new WakeReminderService(reminders, dispatcher);
    }

    @Test
    void dispatchesRecentMainSleepWhenAdaptiveDeliveryIsEnabled() {
        UUID userId = UUID.randomUUID();
        var preference = ReminderPreference.create(userId, "DAILY_CHECK_IN");
        preference.update(true, LocalTime.of(9, 0), "Asia/Ho_Chi_Minh", true);
        OffsetDateTime wokeAt = OffsetDateTime.now().minusMinutes(20);
        var request = new ReminderDtos.WakeDetected(
                userId, UUID.randomUUID(), wokeAt.minusHours(7), wokeAt);
        when(reminders.findByUserIdAndReminderTypeForUpdate(userId, "DAILY_CHECK_IN"))
                .thenReturn(Optional.of(preference));
        when(dispatcher.dispatch(org.mockito.ArgumentMatchers.eq(preference), org.mockito.ArgumentMatchers.any()))
                .thenReturn(ReminderDispatchService.Outcome.SENT);

        var result = service.handle(request);

        assertThat(result.accepted()).isTrue();
        assertThat(result.notificationSent()).isTrue();
        assertThat(result.outcome()).isEqualTo("SENT");
    }

    @Test
    void ignoresNapAndDoesNotConsumeDailyReminder() {
        UUID userId = UUID.randomUUID();
        var preference = ReminderPreference.create(userId, "DAILY_CHECK_IN");
        preference.update(true, LocalTime.of(9, 0), "Asia/Ho_Chi_Minh", true);
        OffsetDateTime wokeAt = OffsetDateTime.now().minusMinutes(10);
        var request = new ReminderDtos.WakeDetected(
                userId, UUID.randomUUID(), wokeAt.minusMinutes(90), wokeAt);
        when(reminders.findByUserIdAndReminderTypeForUpdate(userId, "DAILY_CHECK_IN"))
                .thenReturn(Optional.of(preference));

        var result = service.handle(request);

        assertThat(result.accepted()).isFalse();
        assertThat(result.outcome()).isEqualTo("INVALID_SLEEP_DURATION");
        verify(dispatcher, never()).dispatch(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }
}
