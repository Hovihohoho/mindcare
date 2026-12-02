package com.mindcare.emotionservice.stressprediction.event;

import java.util.UUID;
import java.time.LocalDate;

public record StressPredictionAlertEvent(UUID predictionId, UUID userId, LocalDate featureDate, int stressScore, String alertLevel) {
}
