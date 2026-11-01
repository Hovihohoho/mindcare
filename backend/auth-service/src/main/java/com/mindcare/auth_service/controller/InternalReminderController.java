package com.mindcare.auth_service.controller;

import com.mindcare.auth_service.dto.ApiResponse;
import com.mindcare.auth_service.dto.ReminderDtos;
import com.mindcare.auth_service.service.WakeReminderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequiredArgsConstructor
public class InternalReminderController {
    private final WakeReminderService wakeReminders;

    @PostMapping("/api/auth/internal/reminders/wake-detected")
    public ApiResponse<ReminderDtos.WakeResult> wakeDetected(
            @RequestHeader("X-Internal-Secret") String suppliedSecret,
            @Value("${app.internal-secret}") String expectedSecret,
            @Valid @RequestBody ReminderDtos.WakeDetected request
    ) {
        if (!expectedSecret.equals(suppliedSecret)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return ApiResponse.success("Wake signal processed", wakeReminders.handle(request));
    }
}
