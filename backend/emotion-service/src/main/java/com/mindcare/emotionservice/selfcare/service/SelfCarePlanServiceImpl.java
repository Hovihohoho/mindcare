package com.mindcare.emotionservice.selfcare.service;

import com.mindcare.emotionservice.selfcare.dto.*;
import com.mindcare.emotionservice.selfcare.entity.*;
import com.mindcare.emotionservice.selfcare.repository.*;
import com.mindcare.emotionservice.healthmetric.service.HealthBenchmarkService;
import com.mindcare.emotionservice.healthmetric.dto.HealthBenchmarkEvaluation;
import com.mindcare.emotionservice.shared.exception.InvalidRequestException;
import com.mindcare.emotionservice.shared.exception.ResourceNotFoundException;
import com.mindcare.emotionservice.shared.exception.ResourceConflictException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.persistence.EntityManager;

@Service
@RequiredArgsConstructor
public class SelfCarePlanServiceImpl implements SelfCarePlanService {
    private final SelfCarePlanRepository planRepository;
    private final SelfCareActivityRepository activityRepository;
    private final SelfCareCompletionRepository completionRepository;
    private final SelfCarePlanTemplateRegistry templateRegistry;
    private final HealthBenchmarkService healthBenchmarkService;
    private final EntityManager entityManager;

    @Override
    @Transactional(readOnly = true)
    public SelfCarePlanResponse get(UUID userId, LocalDate today) {
        List<SelfCarePlanEntity> plans = planRepository.findAllByUserIdAndStatusOrderByCreatedAtAsc(userId, SelfCarePlanStatus.ACTIVE);
        if (plans.isEmpty()) throw new ResourceNotFoundException("Self-care plan");
        if (plans.size() > 1) throw new ResourceConflictException("MULTIPLE_ACTIVE_PLANS", "Use the self-care plans collection endpoint");
        return response(plans.get(0), userId, today);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SelfCarePlanResponse> getActive(UUID userId, LocalDate today) {
        return planRepository.findAllByUserIdAndStatusOrderByCreatedAtAsc(userId, SelfCarePlanStatus.ACTIVE).stream()
                .map(plan -> response(plan, userId, today)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SelfCarePlanResponse> getAll(UUID userId, LocalDate today) {
        return planRepository.findAllByUserIdAndStatusInOrderByCreatedAtAsc(
                        userId, List.of(SelfCarePlanStatus.ACTIVE, SelfCarePlanStatus.PAUSED)).stream()
                .map(plan -> response(plan, userId, today)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SelfCarePlanResponse get(UUID userId, UUID planId, LocalDate today) {
        return response(requirePlan(userId, planId), userId, today);
    }

    @Override
    @Transactional
    public SelfCarePlanResponse upsert(UUID userId, UpsertSelfCarePlanRequest request, LocalDate today) {
        ensureUniqueCodes(request.activities());
        return saveTemplate(userId, templateRegistry.match(request), today);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SelfCarePlanTemplateResponse> templates() {
        return templateRegistry.all();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SelfCarePlanRecommendationResponse> recommendations(UUID userId) {
        Map<String, List<HealthBenchmarkEvaluation>> byTemplate = healthBenchmarkService.evaluate(userId).stream()
                .filter(item -> item.alertTriggered() && item.recommendedPlanTemplateCode() != null)
                .collect(java.util.stream.Collectors.groupingBy(HealthBenchmarkEvaluation::recommendedPlanTemplateCode,
                        LinkedHashMap::new, java.util.stream.Collectors.toList()));
        return byTemplate.values().stream().map(items -> {
            HealthBenchmarkEvaluation primary = items.get(0);
            List<String> reasons = items.stream()
                    .map(item -> item.reasonCode() + ": " + item.message())
                    .distinct()
                    .toList();
            return new SelfCarePlanRecommendationResponse(primary.recommendedPlanTemplateCode(), primary.reasonCode(),
                    primary.message(), primary.observedValue(), primary.unit(), primary.policyKey(),
                    primary.policyVersion(), primary.sourceUrl(), reasons);
        }).toList();
    }

    @Override
    @Transactional
    public SelfCarePlanResponse applyTemplate(UUID userId, String templateCode, LocalDate today) {
        var template = templateRegistry.require(templateCode);
        lockUserPlans(userId);
        if (planRepository.existsByUserIdAndTemplateCodeAndStatus(userId, templateCode, SelfCarePlanStatus.ACTIVE)) {
            throw new ResourceConflictException("TEMPLATE_ALREADY_ACTIVE", "This self-care template is already active");
        }
        if (planRepository.countByUserIdAndStatus(userId, SelfCarePlanStatus.ACTIVE) >= 2) {
            throw new ResourceConflictException("ACTIVE_PLAN_LIMIT_REACHED", "At most two self-care plans may be active");
        }
        return createTemplate(userId, template, today);
    }

    private SelfCarePlanResponse saveTemplate(UUID userId, SelfCarePlanTemplateResponse template, LocalDate today) {
        lockUserPlans(userId);
        if (planRepository.existsByUserIdAndTemplateCodeAndStatus(userId, template.templateCode(), SelfCarePlanStatus.ACTIVE))
            throw new ResourceConflictException("TEMPLATE_ALREADY_ACTIVE", "This self-care template is already active");
        if (planRepository.countByUserIdAndStatus(userId, SelfCarePlanStatus.ACTIVE) >= 2)
            throw new ResourceConflictException("ACTIVE_PLAN_LIMIT_REACHED", "At most two self-care plans may be active");
        return createTemplate(userId, template, today);
    }

    private SelfCarePlanResponse createTemplate(UUID userId, SelfCarePlanTemplateResponse template, LocalDate today) {
        SelfCarePlanEntity plan = new SelfCarePlanEntity(userId, template.goal());
        List<SelfCareActivityEntity> activities = new ArrayList<>();
        for (int index = 0; index < template.activities().size(); index++) {
            var item = template.activities().get(index);
            activities.add(new SelfCareActivityEntity(
                    item.activityCode(), item.title().trim(), item.targetPerWeek(), index));
        }
        plan.replace(template.goal(), activities);
        plan.applyTemplate(template.templateCode(), template.templateVersion(), template.sourceUrl());
        return response(planRepository.saveAndFlush(plan), userId, today);
    }

    @Override
    @Transactional
    public SelfCarePlanResponse updateStatus(UUID userId, UUID planId, String status, LocalDate today) {
        SelfCarePlanStatus requested = SelfCarePlanStatus.valueOf(status);
        if (requested == SelfCarePlanStatus.ACTIVE) {
            lockUserPlans(userId);
            SelfCarePlanEntity plan = requirePlan(userId, planId);
            if (plan.getStatus() != SelfCarePlanStatus.ACTIVE) {
                if (plan.getTemplateCode() != null
                        && planRepository.existsByUserIdAndTemplateCodeAndStatus(userId, plan.getTemplateCode(), SelfCarePlanStatus.ACTIVE))
                    throw new ResourceConflictException("TEMPLATE_ALREADY_ACTIVE", "This self-care template is already active");
                if (planRepository.countByUserIdAndStatus(userId, SelfCarePlanStatus.ACTIVE) >= 2)
                    throw new ResourceConflictException("ACTIVE_PLAN_LIMIT_REACHED", "At most two self-care plans may be active");
            }
            plan.setStatus(requested);
            return response(planRepository.saveAndFlush(plan), userId, today);
        }
        SelfCarePlanEntity plan = requirePlan(userId, planId);
        plan.setStatus(requested);
        return response(planRepository.saveAndFlush(plan), userId, today);
    }

    @Override
    @Transactional
    public SelfCarePlanResponse complete(UUID userId, UUID activityId, LocalDate date, LocalDate today) {
        validateCompletionDate(date, today);
        SelfCareActivityEntity activity = requireActivity(userId, activityId);
        completionRepository.findByActivityIdAndCompletedOn(activityId, date)
                .orElseGet(() -> completionRepository.save(new SelfCareCompletionEntity(activity, date)));
        return response(requirePlan(userId), userId, today);
    }

    @Override
    @Transactional
    public SelfCarePlanResponse undo(UUID userId, UUID activityId, LocalDate date, LocalDate today) {
        validateCompletionDate(date, today);
        requireActivity(userId, activityId);
        completionRepository.findByActivityIdAndCompletedOn(activityId, date)
                .ifPresent(completionRepository::delete);
        completionRepository.flush();
        return response(requirePlan(userId), userId, today);
    }

    @Override
    @Transactional
    public SelfCarePlanResponse complete(UUID userId, UUID planId, UUID activityId, LocalDate date, LocalDate today) {
        SelfCarePlanEntity plan = requirePlan(userId, planId);
        if (plan.getStatus() != SelfCarePlanStatus.ACTIVE) throw new ResourceConflictException("PLAN_NOT_ACTIVE", "Only active plans can be updated");
        validateCompletionDate(date, today);
        SelfCareActivityEntity activity = activityRepository.findByIdAndPlanIdAndPlanUserId(activityId, planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Self-care activity"));
        completionRepository.findByActivityIdAndCompletedOn(activityId, date)
                .orElseGet(() -> completionRepository.save(new SelfCareCompletionEntity(activity, date)));
        return response(requirePlan(userId, planId), userId, today);
    }

    @Override
    @Transactional
    public SelfCarePlanResponse undo(UUID userId, UUID planId, UUID activityId, LocalDate date, LocalDate today) {
        SelfCarePlanEntity plan = requirePlan(userId, planId);
        if (plan.getStatus() != SelfCarePlanStatus.ACTIVE) throw new ResourceConflictException("PLAN_NOT_ACTIVE", "Only active plans can be updated");
        validateCompletionDate(date, today);
        activityRepository.findByIdAndPlanIdAndPlanUserId(activityId, planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Self-care activity"));
        completionRepository.findByActivityIdAndCompletedOn(activityId, date).ifPresent(completionRepository::delete);
        completionRepository.flush();
        return response(requirePlan(userId, planId), userId, today);
    }

    private SelfCarePlanEntity requirePlan(UUID userId) {
        List<SelfCarePlanEntity> plans = planRepository.findAllByUserIdAndStatusOrderByCreatedAtAsc(userId, SelfCarePlanStatus.ACTIVE);
        if (plans.size() > 1) throw new ResourceConflictException("MULTIPLE_ACTIVE_PLANS", "Use the plan-scoped self-care API");
        return plans.stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Self-care plan"));
    }

    private SelfCarePlanEntity requirePlan(UUID userId, UUID planId) {
        return planRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Self-care plan"));
    }

    private void lockUserPlans(UUID userId) {
        entityManager.createNativeQuery("SELECT pg_advisory_xact_lock(hashtextextended(CAST(:userId AS text), 0))")
                .setParameter("userId", userId.toString()).getSingleResult();
    }

    private SelfCareActivityEntity requireActivity(UUID userId, UUID activityId) {
        return activityRepository.findByIdAndPlanUserId(activityId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Self-care activity"));
    }

    private SelfCarePlanResponse response(SelfCarePlanEntity plan, UUID userId, LocalDate today) {
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<SelfCareCompletionEntity> completions = completionRepository
                .findByActivityPlanUserIdAndCompletedOnBetween(userId, weekStart, today);
        Map<UUID, Long> counts = completions.stream().collect(Collectors.groupingBy(
                item -> item.getActivity().getId(), Collectors.counting()));
        Set<UUID> completedToday = completions.stream()
                .filter(item -> item.getCompletedOn().equals(today))
                .map(item -> item.getActivity().getId()).collect(Collectors.toSet());
        SelfCarePlanTemplateResponse template = plan.getTemplateCode() == null ? null : templateRegistry.require(plan.getTemplateCode());
        List<SelfCarePlanResponse.ActivityResponse> activities = plan.getActivities().stream().map(item -> {
            var content = template == null ? null : template.activities().stream()
                    .filter(value -> value.activityCode().equals(item.getActivityCode())).findFirst().orElse(null);
            return new SelfCarePlanResponse.ActivityResponse(item.getId(), item.getActivityCode(), item.getTitle(),
                        content == null ? item.getTitle() : content.shortDescription(),
                        content == null ? "Thực hiện hoạt động theo nhịp phù hợp với bạn và dừng lại nếu thấy không thoải mái." : content.instructions(),
                        content == null ? null : content.evidenceSourceTitle(), content == null ? null : content.evidenceSourceUrl(),
                        content == null ? null : content.evidenceSection(), content == null ? null : content.evidenceNote(),
                        content == null ? 0 : content.estimatedMinutes(),
                        item.getTargetPerWeek(), counts.getOrDefault(item.getId(), 0L).intValue(),
                        completedToday.contains(item.getId()));
        }).toList();
        String title = template == null ? plan.getGoal().name() : template.title();
        return new SelfCarePlanResponse(plan.getId(), title, plan.getGoal(), plan.getStatus().name(), plan.getTemplateCode(), plan.getTemplateVersion(),
                template == null ? null : template.sourceTitle(), plan.getSourceUrl(), weekStart,
                activities.stream().mapToInt(SelfCarePlanResponse.ActivityResponse::completedThisWeek).sum(),
                activities.stream().mapToInt(SelfCarePlanResponse.ActivityResponse::targetPerWeek).sum(),
                activities, plan.getUpdatedAt());
    }

    private void ensureUniqueCodes(List<UpsertSelfCarePlanRequest.ActivityRequest> activities) {
        Set<String> seen = new HashSet<>();
        if (activities.stream().map(UpsertSelfCarePlanRequest.ActivityRequest::activityCode).anyMatch(code -> !seen.add(code))) {
            throw new InvalidRequestException("DUPLICATE_ACTIVITY_CODE", "Mỗi hoạt động chỉ được xuất hiện một lần");
        }
    }

    private void validateCompletionDate(LocalDate date, LocalDate today) {
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        if (date.isAfter(today) || date.isBefore(weekStart)) {
            throw new InvalidRequestException("COMPLETION_DATE_OUT_OF_RANGE", "Chỉ có thể cập nhật hoạt động trong tuần hiện tại");
        }
    }
}
