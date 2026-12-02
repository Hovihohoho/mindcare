package com.mindcare.auth_service.controller;

import com.mindcare.auth_service.dto.ApiResponse;
import com.mindcare.auth_service.dto.UserSummary;
import com.mindcare.auth_service.entity.AdminAuditLog;
import com.mindcare.auth_service.entity.Role;
import com.mindcare.auth_service.entity.User;
import com.mindcare.auth_service.repository.AdminAuditLogRepository;
import com.mindcare.auth_service.repository.RoleRepository;
import com.mindcare.auth_service.repository.UserRepository;
import com.mindcare.auth_service.service.AccountService;
import com.mindcare.auth_service.service.AuditService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/admin/management")
@RequiredArgsConstructor
public class AdminManagementController {
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AdminAuditLogRepository auditRepository;
    private final AuditService auditService;
    private final AccountService accountService;

    @GetMapping("/dashboard")
    public ApiResponse<Map<String, Long>> dashboard() {
        return ApiResponse.success("Thống kê quản trị", Map.of(
                "totalUsers", userRepository.count(),
                "activeUsers", userRepository.countByIsActiveTrue()));
    }

    @GetMapping("/users")
    public ApiResponse<Page<UserSummary>> users(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> result = search.isBlank() ? userRepository.findAll(pageable)
                : userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                        search.trim(), search.trim(), pageable);
        return ApiResponse.success("Danh sách người dùng", result.map(UserSummary::from));
    }

    @PatchMapping("/users/{id}/active")
    @Transactional
    public ApiResponse<UserSummary> active(Authentication auth, @PathVariable UUID id,
                                            @RequestBody ActiveRequest request) {
        User user = find(id);
        if (user.getEmail().equalsIgnoreCase(auth.getName()) && !request.active()) {
            throw new RuntimeException("Admin không thể tự khóa tài khoản đang sử dụng");
        }
        String before = activeLabel(user);
        user.setIsActive(request.active());
        User saved = userRepository.save(user);
        if (!request.active()) accountService.revokeAllSessions(id);
        auditService.record(auth.getName(), request.active() ? "UNLOCK_USER" : "LOCK_USER",
                "USER", id.toString(), null, userLabel(user) + " / Trạng thái", before, activeLabel(saved));
        return ApiResponse.success("Đã cập nhật trạng thái", UserSummary.from(saved));
    }

    @PatchMapping("/users/{id}/role")
    @Transactional
    public ApiResponse<UserSummary> role(Authentication auth, @PathVariable UUID id,
                                          @RequestBody RoleRequest request) {
        if (!"ROLE_USER".equals(request.role()) && !"ROLE_ADMIN".equals(request.role())) {
            throw new RuntimeException("Vai trò không hợp lệ");
        }
        Role role = roleRepository.findByName(request.role())
                .orElseThrow(() -> new RuntimeException("Vai trò không hợp lệ"));
        User user = find(id);
        if (user.getEmail().equalsIgnoreCase(auth.getName()) && !"ROLE_ADMIN".equals(request.role())) {
            throw new RuntimeException("Admin không thể tự hạ quyền tài khoản đang sử dụng");
        }
        String before = roleLabel(user);
        user.setRole(role);
        User saved = userRepository.save(user);
        accountService.revokeAllSessions(id);
        auditService.record(auth.getName(), "CHANGE_ROLE", "USER", id.toString(), request.role(),
                userLabel(user) + " / Vai trò", before, roleLabel(saved));
        return ApiResponse.success("Đã cập nhật vai trò", UserSummary.from(saved));
    }

    @DeleteMapping("/users/{id}")
    @Transactional
    public ApiResponse<Void> deleteUser(Authentication auth, @PathVariable UUID id) {
        User user = find(id);
        if (user.getEmail().equalsIgnoreCase(auth.getName())) {
            throw new RuntimeException("Admin không thể tự xóa tài khoản đang sử dụng");
        }
        String detail = user.getEmail() + " (" + user.getRole().getName() + ")";
        auditService.record(auth.getName(), "DELETE_USER", "USER", id.toString(), detail,
                userLabel(user), roleLabel(user) + " · " + activeLabel(user), "Đã xóa tài khoản");
        userRepository.delete(user);
        userRepository.flush();
        return ApiResponse.success("Đã xóa người dùng", null);
    }

    @GetMapping("/audit-logs")
    @Transactional(readOnly = true)
    public ApiResponse<Page<AuditResponse>> auditLogs(
            @RequestParam(required = false) String targetType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<AdminAuditLog> logs = targetType == null || targetType.isBlank()
                ? auditRepository.findAllByOrderByCreatedAtDesc(pageable)
                : auditRepository.findByTargetTypeOrderByCreatedAtDesc(targetType, pageable);
        return ApiResponse.success("Nhật ký quản trị", logs.map(AuditResponse::from));
    }

    @PostMapping("/audit-logs")
    public ApiResponse<Void> recordAdminAction(Authentication auth, @Valid @RequestBody AuditRequest request) {
        auditService.recordAdminAction(auth.getName(), request.action(), request.targetType(),
                request.targetId(), request.detail(), request.targetLabel(), request.beforeValue(), request.afterValue());
        return ApiResponse.success("Đã ghi nhận hoạt động quản trị", null);
    }

    private User find(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));
    }

    public record ActiveRequest(boolean active) {}
    private static String userLabel(User user) {
        return "Người dùng / " + user.getFullName() + " (" + user.getEmail() + ")";
    }

    private static String activeLabel(User user) {
        return Boolean.TRUE.equals(user.getIsActive()) ? "Hoạt động" : "Đã khóa";
    }

    private static String roleLabel(User user) {
        return "ROLE_ADMIN".equals(user.getRole().getName()) ? "Quản trị viên" : "Người sử dụng";
    }

    public record RoleRequest(String role) {}
    public record AuditRequest(
            @NotBlank @Size(max = 80) String action,
            @NotBlank @Size(max = 30) String targetType,
            @NotBlank @Size(max = 120) String targetId,
            @Size(max = 500) String detail,
            @Size(max = 1000) String targetLabel,
            @Size(max = 10000) String beforeValue,
            @Size(max = 10000) String afterValue) {}
    public record AuditResponse(UUID id, String adminEmail, String adminName, String action, String targetType,
                                String targetId, String detail, OffsetDateTime createdAt,
                                String targetLabel, String beforeValue, String afterValue) {
        static AuditResponse from(AdminAuditLog log) {
            return new AuditResponse(log.getId(),
                    log.getAdminEmail() != null ? log.getAdminEmail() : log.getAdmin() == null ? null : log.getAdmin().getEmail(),
                    log.getAdminName() != null ? log.getAdminName() : log.getAdmin() == null ? null : log.getAdmin().getFullName(),
                    log.getAction(), log.getTargetType(), log.getTargetId(), log.getDetail(), log.getCreatedAt(),
                    log.getTargetLabel(), log.getBeforeValue(), log.getAfterValue());
        }
    }
}
