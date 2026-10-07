package com.mindcare.auth_service.notification;

import com.mindcare.auth_service.repository.ReminderPreferenceRepository;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ReminderScheduler {
    private final ReminderPreferenceRepository reminders;
    private final ReminderDispatchService dispatcher;

    @Scheduled(cron = "0 * * * * *")
    public void sendDueReminders() {
        Instant now = Instant.now();
        for (var candidate : reminders.findByEnabledTrue()) {
            dispatcher.dispatchIfDue(candidate.getUserId(), candidate.getReminderType(), now);
        }
    }
}
