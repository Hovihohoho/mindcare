package com.mindcare.emotionservice.selfcare.service;

import com.mindcare.emotionservice.selfcare.dto.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.UUID;

public interface SelfCarePlanService {
    SelfCarePlanResponse get(UUID userId, LocalDate today);
    List<SelfCarePlanResponse> getActive(UUID userId, LocalDate today);
    List<SelfCarePlanResponse> getAll(UUID userId, LocalDate today);
    SelfCarePlanResponse get(UUID userId, UUID planId, LocalDate today);
    SelfCarePlanResponse upsert(UUID userId, UpsertSelfCarePlanRequest request, LocalDate today);
    SelfCarePlanResponse complete(UUID userId, UUID activityId, LocalDate date, LocalDate today);
    SelfCarePlanResponse undo(UUID userId, UUID activityId, LocalDate date, LocalDate today);
    List<SelfCarePlanTemplateResponse> templates();
    List<SelfCarePlanRecommendationResponse> recommendations(UUID userId);
    SelfCarePlanResponse applyTemplate(UUID userId, String templateCode, LocalDate today);
    SelfCarePlanResponse updateStatus(UUID userId, UUID planId, String status, LocalDate today);
    SelfCarePlanResponse complete(UUID userId, UUID planId, UUID activityId, LocalDate date, LocalDate today);
    SelfCarePlanResponse undo(UUID userId, UUID planId, UUID activityId, LocalDate date, LocalDate today);
}
