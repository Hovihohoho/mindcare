package com.mindcare.emotionservice.selfcare.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateSelfCarePlanStatusRequest(@NotNull Status status) {
    public enum Status { ACTIVE, PAUSED, ARCHIVED }
}
