package com.mindcare.auth_service.repository;

import com.mindcare.auth_service.entity.ReminderPreference;
import java.util.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReminderPreferenceRepository extends JpaRepository<ReminderPreference, UUID> {
    List<ReminderPreference> findByUserIdOrderByReminderType(UUID userId);
    Optional<ReminderPreference> findByUserIdAndReminderType(UUID userId, String reminderType);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT reminder FROM ReminderPreference reminder WHERE reminder.userId = :userId AND reminder.reminderType = :reminderType")
    Optional<ReminderPreference> findByUserIdAndReminderTypeForUpdate(
            @Param("userId") UUID userId,
            @Param("reminderType") String reminderType);
    List<ReminderPreference> findByEnabledTrue();
}
