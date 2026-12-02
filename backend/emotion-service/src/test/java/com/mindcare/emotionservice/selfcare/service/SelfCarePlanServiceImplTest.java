package com.mindcare.emotionservice.selfcare.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.mindcare.emotionservice.selfcare.dto.UpsertSelfCarePlanRequest;
import com.mindcare.emotionservice.selfcare.entity.SelfCarePlanEntity;
import com.mindcare.emotionservice.selfcare.entity.SelfCareGoal;
import com.mindcare.emotionservice.selfcare.entity.SelfCarePlanStatus;
import com.mindcare.emotionservice.selfcare.repository.*;
import com.mindcare.emotionservice.shared.exception.InvalidRequestException;
import com.mindcare.emotionservice.healthmetric.service.HealthBenchmarkService;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;

class SelfCarePlanServiceImplTest {
    private SelfCarePlanRepository plans;
    private SelfCareCompletionRepository completions;
    private EntityManager entityManager;
    private SelfCarePlanServiceImpl service;

    @BeforeEach
    void setUp() {
        plans = mock(SelfCarePlanRepository.class);
        completions = mock(SelfCareCompletionRepository.class);
        entityManager = mock(EntityManager.class);
        Query lockQuery = mock(Query.class);
        when(entityManager.createNativeQuery(anyString())).thenReturn(lockQuery);
        when(lockQuery.setParameter(anyString(), (Object) any())).thenReturn(lockQuery);
        when(lockQuery.getSingleResult()).thenReturn(null);
        service = new SelfCarePlanServiceImpl(plans, mock(SelfCareActivityRepository.class), completions,
                new SelfCarePlanTemplateRegistry(), mock(HealthBenchmarkService.class), entityManager);
    }

    @Test
    void createsPlanForAuthenticatedOwnerWithWeeklyTargets() {
        UUID userId = UUID.randomUUID();
        var request = new UpsertSelfCarePlanRequest(SelfCareGoal.REDUCE_STRESS, List.of(
                new UpsertSelfCarePlanRequest.ActivityRequest("GROUNDING", "Thực hành Grounding", 5),
                new UpsertSelfCarePlanRequest.ActivityRequest("NOTICE_AND_NAME", "Nhận biết và gọi tên suy nghĩ, cảm xúc", 5),
                new UpsertSelfCarePlanRequest.ActivityRequest("UNHOOKING", "Thực hành gỡ khỏi suy nghĩ khó chịu", 3),
                new UpsertSelfCarePlanRequest.ActivityRequest("ACT_ON_VALUES", "Thực hiện một hành động theo giá trị cá nhân", 3),
                new UpsertSelfCarePlanRequest.ActivityRequest("SELF_KINDNESS", "Thực hành tử tế với bản thân", 3)));
        when(plans.existsByUserIdAndTemplateCodeAndStatus(userId, "STRESS_WHO_V1", SelfCarePlanStatus.ACTIVE)).thenReturn(false);
        when(plans.countByUserIdAndStatus(userId, SelfCarePlanStatus.ACTIVE)).thenReturn(0L);
        when(plans.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(completions.findByActivityPlanUserIdAndCompletedOnBetween(eq(userId), any(), any()))
                .thenReturn(List.of());

        var response = service.upsert(userId, request, LocalDate.of(2026, 8, 24));

        assertThat(response.goal()).isEqualTo(SelfCareGoal.REDUCE_STRESS);
        assertThat(response.activities()).hasSize(5);
        assertThat(response.targetThisWeek()).isEqualTo(19);
        assertThat(response.templateCode()).isEqualTo("STRESS_WHO_V1");
        verify(plans).saveAndFlush(any());
    }

    @Test
    void rejectsDuplicateActivityCodes() {
        var item = new UpsertSelfCarePlanRequest.ActivityRequest("SHORT_WALK", "Đi bộ nhẹ", 3);
        var request = new UpsertSelfCarePlanRequest(SelfCareGoal.BUILD_BALANCE, List.of(item, item));

        assertThatThrownBy(() -> service.upsert(UUID.randomUUID(), request, LocalDate.of(2026, 8, 24)))
                .isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(plans);
    }

    @Test
    void createsDifferentTemplateAlongsideExistingPlan() {
        UUID userId = UUID.randomUUID();
        when(plans.existsByUserIdAndTemplateCodeAndStatus(userId, "ANXIETY_WHO_V1", SelfCarePlanStatus.ACTIVE)).thenReturn(false);
        when(plans.countByUserIdAndStatus(userId, SelfCarePlanStatus.ACTIVE)).thenReturn(1L);
        when(plans.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(completions.findByActivityPlanUserIdAndCompletedOnBetween(eq(userId), any(), any()))
                .thenReturn(List.of());

        var response = service.applyTemplate(userId, "ANXIETY_WHO_V1", LocalDate.of(2026, 10, 7));

        org.assertj.core.api.Assertions.assertThat(response.templateCode()).isEqualTo("ANXIETY_WHO_V1");
        org.assertj.core.api.Assertions.assertThat(response.activities()).hasSize(5);
        verify(plans).saveAndFlush(any(SelfCarePlanEntity.class));
    }

    @Test
    void rejectsThirdActivePlan() {
        UUID userId = UUID.randomUUID();
        when(plans.existsByUserIdAndTemplateCodeAndStatus(userId, "ANXIETY_WHO_V1", SelfCarePlanStatus.ACTIVE)).thenReturn(false);
        when(plans.countByUserIdAndStatus(userId, SelfCarePlanStatus.ACTIVE)).thenReturn(2L);
        assertThatThrownBy(() -> service.applyTemplate(userId, "ANXIETY_WHO_V1", LocalDate.of(2026, 10, 7)))
                .isInstanceOf(com.mindcare.emotionservice.shared.exception.ResourceConflictException.class)
                .hasMessageContaining("At most two");
        verify(plans, never()).saveAndFlush(any());
    }

    @Test
    void rejectsDuplicateActiveTemplate() {
        UUID userId = UUID.randomUUID();
        when(plans.existsByUserIdAndTemplateCodeAndStatus(userId, "STRESS_WHO_V1", SelfCarePlanStatus.ACTIVE)).thenReturn(true);
        assertThatThrownBy(() -> service.applyTemplate(userId, "STRESS_WHO_V1", LocalDate.of(2026, 10, 7)))
                .isInstanceOf(com.mindcare.emotionservice.shared.exception.ResourceConflictException.class)
                .hasMessageContaining("already active");
        verify(plans, never()).saveAndFlush(any());
    }

    @Test
    void planDetailCannotBeReadByAnotherOwner() {
        UUID otherUser = UUID.randomUUID();
        UUID planId = UUID.randomUUID();
        when(plans.findByIdAndUserId(planId, otherUser)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.get(otherUser, planId, LocalDate.of(2026, 10, 7)))
                .isInstanceOf(com.mindcare.emotionservice.shared.exception.ResourceNotFoundException.class);
        verify(completions, never()).findByActivityPlanUserIdAndCompletedOnBetween(any(), any(), any());
    }
}
