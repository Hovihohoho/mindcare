package com.mindcare.emotionservice.selfcare.controller;

import com.mindcare.emotionservice.selfcare.dto.*;
import com.mindcare.emotionservice.selfcare.service.SelfCarePlanService;
import com.mindcare.emotionservice.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping(path = "/api/v1/self-care-plans", produces = MediaType.APPLICATION_JSON_VALUE)
@RequiredArgsConstructor
public class SelfCarePlansController {
    private final SelfCarePlanService service;
    private final Clock clock;

    @GetMapping
    List<SelfCarePlanResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.getAll(user.userId(), LocalDate.now(clock));
    }

    @GetMapping("/{planId}")
    SelfCarePlanResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID planId) {
        return service.get(user.userId(), planId, LocalDate.now(clock));
    }

    @GetMapping("/templates")
    List<SelfCarePlanTemplateResponse> templates() { return service.templates(); }

    @GetMapping("/recommendations")
    List<SelfCarePlanRecommendationResponse> recommendations(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.recommendations(user.userId());
    }

    @PostMapping("/templates/{templateCode}:apply")
    SelfCarePlanResponse apply(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable String templateCode) {
        return service.applyTemplate(user.userId(), templateCode, LocalDate.now(clock));
    }

    @PatchMapping(path = "/{planId}/status", consumes = MediaType.APPLICATION_JSON_VALUE)
    SelfCarePlanResponse status(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID planId,
                                @Valid @RequestBody UpdateSelfCarePlanStatusRequest request) {
        return service.updateStatus(user.userId(), planId, request.status().name(), LocalDate.now(clock));
    }

    @PostMapping(path = "/{planId}/activities/{activityId}/completions", consumes = MediaType.APPLICATION_JSON_VALUE)
    SelfCarePlanResponse complete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID planId,
                                  @PathVariable UUID activityId, @Valid @RequestBody CompleteSelfCareActivityRequest request) {
        return service.complete(user.userId(), planId, activityId, request.completedOn(), LocalDate.now(clock));
    }

    @DeleteMapping("/{planId}/activities/{activityId}/completions/{date}")
    SelfCarePlanResponse undo(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID planId,
                              @PathVariable UUID activityId, @PathVariable LocalDate date) {
        return service.undo(user.userId(), planId, activityId, date, LocalDate.now(clock));
    }
}
