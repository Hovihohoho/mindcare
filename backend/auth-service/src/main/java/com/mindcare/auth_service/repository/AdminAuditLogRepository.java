package com.mindcare.auth_service.repository;

import com.mindcare.auth_service.entity.AdminAuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLog, UUID> {
    @EntityGraph(attributePaths = "admin")
    Page<AdminAuditLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = "admin")
    Page<AdminAuditLog> findByTargetTypeOrderByCreatedAtDesc(String targetType, Pageable pageable);
}
