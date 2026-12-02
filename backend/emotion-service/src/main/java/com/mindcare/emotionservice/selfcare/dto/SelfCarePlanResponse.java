package com.mindcare.emotionservice.selfcare.dto;

import com.mindcare.emotionservice.selfcare.entity.SelfCareGoal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record SelfCarePlanResponse(
        UUID id,
        String title,
        SelfCareGoal goal,
        String status,
        String templateCode,
        String templateVersion,
        String sourceTitle,
        String sourceUrl,
        LocalDate weekStartedOn,
        int completedThisWeek,
        int targetThisWeek,
        List<ActivityResponse> activities,
        OffsetDateTime updatedAt
) {
    public record ActivityResponse(
            UUID id, String activityCode, String title, String shortDescription, String instructions,
            String evidenceSourceTitle, String evidenceSourceUrl, String evidenceSection, String evidenceNote, int estimatedMinutes, int targetPerWeek,
            int completedThisWeek, boolean completedToday
    ) {}
}
