package com.mindcare.auth_service.service;

import com.mindcare.auth_service.entity.AdminAuditLog;
import com.mindcare.auth_service.repository.AdminAuditLogRepository;
import com.mindcare.auth_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AuditService {
    private static final Map<String, Set<String>> ADMIN_RECORDED_ACTIONS = Map.of(
            "ASSESSMENT", Set.of("PUBLISH_ASSESSMENT", "ARCHIVE_ASSESSMENT", "DELETE_ASSESSMENT"),
            "AI_DOCUMENT", Set.of("UPLOAD_AI_DOCUMENT", "CREATE_AI_DOCUMENT", "REINDEX_AI_DOCUMENT",
                    "ENABLE_AI_DOCUMENT", "DISABLE_AI_DOCUMENT", "DELETE_AI_DOCUMENT")
    );

    private final AdminAuditLogRepository repository;
    private final UserRepository userRepository;

    public void record(String adminEmail, String action, String targetType, String targetId, String detail) {
        record(adminEmail, action, targetType, targetId, detail, null, null, null);
    }

    public void record(String adminEmail, String action, String targetType, String targetId, String detail,
                       String targetLabel, String beforeValue, String afterValue) {
        AdminAuditLog log = new AdminAuditLog();
        var admin = userRepository.findByEmail(adminEmail).orElse(null);
        log.setAdmin(admin);
        log.setAdminName(admin == null ? null : admin.getFullName());
        log.setAdminEmail(adminEmail);
        log.setTargetLabel(targetLabel);
        log.setBeforeValue(beforeValue);
        log.setAfterValue(afterValue);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setDetail(detail);
        repository.save(log);
    }

    public void recordAdminAction(String adminEmail, String action, String targetType, String targetId, String detail,
                                  String targetLabel, String beforeValue, String afterValue) {
        if (!ADMIN_RECORDED_ACTIONS.getOrDefault(targetType, Set.of()).contains(action)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported admin audit action");
        }
        record(adminEmail, action, targetType, targetId, detail, targetLabel, beforeValue, afterValue);
    }
}
