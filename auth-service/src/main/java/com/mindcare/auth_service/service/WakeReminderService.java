package com.mindcare.auth_service.service;

import com.mindcare.auth_service.dto.ReminderDtos;
import com.mindcare.auth_service.notification.ReminderDispatchService;
import com.mindcare.auth_service.repository.ReminderPreferenceRepository;
import jakarta.transaction.Transactional;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class WakeReminderService {
    private static final Duration MIN_SLEEP_DURATION = Duration.ofHours(3);
    private static final Duration MAX_SLEEP_DURATION = Duration.ofHours(16);
    private static final Duration MAX_SIGNAL_AGE = Duration.ofHours(3);
    private static final Duration MAX_FUTURE_SKEW = Duration.ofMinutes(5);

    private final ReminderPreferenceRepository reminders;
    private final ReminderDispatchService dispatcher;

    @Transactional
    public ReminderDtos.WakeResult handle(ReminderDtos.WakeDetected request) {
        var reminder = reminders.findByUserIdAndReminderTypeForUpdate(request.userId(), "DAILY_CHECK_IN")
                .orElse(null);
        if (reminder == null || !reminder.isEnabled() || !reminder.isAdaptiveWakeEnabled()) {
            return ignored("ADAPTIVE_WAKE_DISABLED");
        }

        Instant now = Instant.now();
        Duration sleepDuration = Duration.between(request.sleepStartedAt(), request.wokeAt());
        if (sleepDuration.isNegative() || sleepDuration.compareTo(MIN_SLEEP_DURATION) < 0
                || sleepDuration.compareTo(MAX_SLEEP_DURATION) > 0) {
            return ignored("INVALID_SLEEP_DURATION");
        }
        Instant wokeAt = request.wokeAt().toInstant();
        if (wokeAt.isAfter(now.plus(MAX_FUTURE_SKEW)) || wokeAt.isBefore(now.minus(MAX_SIGNAL_AGE))) {
            return ignored("STALE_WAKE_SIGNAL");
        }

        ReminderDispatchService.Outcome outcome = dispatcher.dispatch(reminder, now);
        return new ReminderDtos.WakeResult(true, outcome == ReminderDispatchService.Outcome.SENT, outcome.name());
    }

    private ReminderDtos.WakeResult ignored(String outcome) {
        return new ReminderDtos.WakeResult(false, false, outcome);
    }
}
