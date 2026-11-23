package com.mindcare.emotionservice.selfcare.dto;

import java.math.BigDecimal;
import java.util.List;

public record SelfCarePlanRecommendationResponse(
        String templateCode,
        String reasonCode,
        String message,
        BigDecimal observedValue,
        String unit,
        String benchmarkPolicyKey,
        String benchmarkPolicyVersion,
        String benchmarkSourceUrl,
        List<String> reasons
) {
    public SelfCarePlanRecommendationResponse {
        reasons = reasons == null ? List.of() : List.copyOf(reasons);
    }
}
