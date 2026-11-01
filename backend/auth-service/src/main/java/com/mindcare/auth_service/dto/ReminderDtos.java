package com.mindcare.auth_service.dto;

import com.mindcare.auth_service.entity.ReminderPreference;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class ReminderDtos {
    private ReminderDtos() {}
    public record Item(UUID id, String reminderType, boolean enabled, LocalTime localTime, String timezone,
                       boolean adaptiveWakeEnabled) {
        public static Item from(ReminderPreference value) {
            return new Item(value.getId(), value.getReminderType(), value.isEnabled(), value.getLocalTime(),
                    value.getTimezone(), value.isAdaptiveWakeEnabled());
        }
    }
    public record Update(@NotNull Boolean enabled, @NotNull LocalTime localTime, @NotBlank String timezone,
                         Boolean adaptiveWakeEnabled) {}
    public record WakeDetected(@NotNull UUID userId, @NotNull UUID eventId,
                               @NotNull OffsetDateTime sleepStartedAt, @NotNull OffsetDateTime wokeAt) {}
    public record WakeResult(boolean accepted, boolean notificationSent, String outcome) {}
}
