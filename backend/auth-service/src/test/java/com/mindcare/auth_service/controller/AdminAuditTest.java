package com.mindcare.auth_service.controller;

import com.mindcare.auth_service.entity.AdminAuditLog;
import com.mindcare.auth_service.entity.Role;
import com.mindcare.auth_service.entity.User;
import com.mindcare.auth_service.repository.AdminAuditLogRepository;
import com.mindcare.auth_service.repository.RoleRepository;
import com.mindcare.auth_service.repository.UserRepository;
import com.mindcare.auth_service.service.AccountService;
import com.mindcare.auth_service.service.AuditService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAuditTest {
    @Mock private UserRepository users;
    @Mock private RoleRepository roles;
    @Mock private AdminAuditLogRepository logs;
    @Mock private AccountService accounts;
    @Mock private Authentication auth;
    private AdminManagementController controller;
    private User actor;
    private User target;

    @BeforeEach
    void setup() {
        actor = new User();
        actor.setFullName("Quản trị viên A");
        actor.setEmail("admin@example.com");
        target = new User();
        target.setId(UUID.randomUUID());
        target.setFullName("Nguyễn An");
        target.setEmail("an@example.com");
        target.setIsActive(true);
        Role role = new Role();
        role.setName("ROLE_USER");
        target.setRole(role);
        when(auth.getName()).thenReturn(actor.getEmail());
        when(users.findByEmail(actor.getEmail())).thenReturn(Optional.of(actor));
        when(users.findById(target.getId())).thenReturn(Optional.of(target));
        controller = new AdminManagementController(users, roles, logs, new AuditService(logs, users), accounts);
    }

    @Test
    void roleChangeKeepsOriginalValueAndActorSnapshot() {
        Role adminRole = new Role();
        adminRole.setName("ROLE_ADMIN");
        when(roles.findByName("ROLE_ADMIN")).thenReturn(Optional.of(adminRole));
        when(users.save(any(User.class))).thenAnswer(call -> call.getArgument(0));

        controller.role(auth, target.getId(), new AdminManagementController.RoleRequest("ROLE_ADMIN"));

        AdminAuditLog log = capturedLog();
        assertThat(log.getBeforeValue()).isEqualTo("Người sử dụng");
        assertThat(log.getAfterValue()).isEqualTo("Quản trị viên");
        assertThat(log.getTargetLabel()).contains("Nguyễn An", "an@example.com", "Vai trò");
        actor.setFullName("Changed name");
        actor.setEmail("changed@example.com");
        log.setAdmin(null); // Deleting the actor must not remove historical identity.
        var response = AdminManagementController.AuditResponse.from(log);
        assertThat(response.adminName()).isEqualTo("Quản trị viên A");
        assertThat(response.adminEmail()).isEqualTo("admin@example.com");
    }

    @Test
    void repeatedLockRecordsActualPreviousState() {
        target.setIsActive(false);
        when(users.save(any(User.class))).thenAnswer(call -> call.getArgument(0));

        controller.active(auth, target.getId(), new AdminManagementController.ActiveRequest(false));

        AdminAuditLog log = capturedLog();
        assertThat(log.getBeforeValue()).isEqualTo("Đã khóa");
        assertThat(log.getAfterValue()).isEqualTo("Đã khóa");
    }

    @Test
    void deletionKeepsTargetIdentityAndPreviousState() {
        controller.deleteUser(auth, target.getId());

        AdminAuditLog log = capturedLog();
        assertThat(log.getTargetLabel()).contains("Nguyễn An", "an@example.com");
        assertThat(log.getBeforeValue()).isEqualTo("Người sử dụng · Hoạt động");
        assertThat(log.getAfterValue()).isEqualTo("Đã xóa tài khoản");
        verify(users).delete(target);
    }

    private AdminAuditLog capturedLog() {
        ArgumentCaptor<AdminAuditLog> captor = ArgumentCaptor.forClass(AdminAuditLog.class);
        verify(logs).save(captor.capture());
        return captor.getValue();
    }
}
