package com.mindcare.emotionservice.selfcare.repository;

import com.mindcare.emotionservice.selfcare.entity.SelfCarePlanEntity;
import com.mindcare.emotionservice.selfcare.entity.SelfCarePlanStatus;
import java.util.List;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SelfCarePlanRepository extends JpaRepository<SelfCarePlanEntity, UUID> {
    @EntityGraph(attributePaths = "activities")
    List<SelfCarePlanEntity> findAllByUserIdAndStatusOrderByCreatedAtAsc(UUID userId, SelfCarePlanStatus status);

    @EntityGraph(attributePaths = "activities")
    List<SelfCarePlanEntity> findAllByUserIdAndStatusInOrderByCreatedAtAsc(UUID userId, Collection<SelfCarePlanStatus> statuses);

    @EntityGraph(attributePaths = "activities")
    Optional<SelfCarePlanEntity> findByIdAndUserId(UUID id, UUID userId);

    long countByUserIdAndStatus(UUID userId, SelfCarePlanStatus status);

    boolean existsByUserIdAndTemplateCodeAndStatus(UUID userId, String templateCode, SelfCarePlanStatus status);
}
