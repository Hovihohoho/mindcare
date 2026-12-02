package com.mindcare.auth_service.migration;

import com.mindcare.auth_service.repository.AdminAuditLogRepository;
import com.mindcare.auth_service.support.AbstractPostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class AdminAuditMigrationIntegrationTest extends AbstractPostgreSqlIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private DataSource dataSource;
    @Autowired private AdminAuditLogRepository logs;

    @Test
    void enrichesLegacyLogsWithoutInventingFirstValueOrOverwritingSnapshots() {
        UUID actor = user("Quản trị viên");
        UUID target = user("Nguyễn An");
        UUID first = log(actor, target, "CHANGE_ROLE", "USER", "ROLE_ADMIN", "2026-01-01T01:00:00Z");
        UUID repeated = log(actor, target, "CHANGE_ROLE", "USER", "ROLE_ADMIN", "2026-01-01T02:00:00Z");
        log(actor, target, "LOCK_USER", "USER", null, "2026-01-01T03:00:00Z");
        UUID last = log(actor, target, "CHANGE_ROLE", "USER", "ROLE_USER", "2026-01-01T04:00:00Z");
        UUID modern = log(actor, target, "CHANGE_ROLE", "USER", "ROLE_ADMIN", "2026-01-01T05:00:00Z");
        jdbc.update("UPDATE auth_schema.admin_audit_logs SET before_value='Original before', "
                + "after_value='Original after', target_label='Original target', admin_name='Original actor' WHERE id=?", modern);

        var migration = new ResourceDatabasePopulator(
                new ClassPathResource("db/migration/V19__Enrich_Legacy_Admin_Audit.sql"));
        migration.setSqlScriptEncoding("UTF-8");
        migration.execute(dataSource);

        assertThat(value(first, "admin_name")).isEqualTo("Quản trị viên");
        assertThat(value(first, "target_label")).contains("Nguyễn An", target + "@mindcare.test", "Vai trò");
        assertThat(value(first, "before_value")).isNull();
        assertThat(value(repeated, "before_value")).isEqualTo("Quản trị viên");
        assertThat(value(last, "before_value")).isEqualTo("Quản trị viên");
        assertThat(value(last, "after_value")).isEqualTo("Người sử dụng");
        assertThat(value(modern, "before_value")).isEqualTo("Original before");
        assertThat(value(modern, "after_value")).isEqualTo("Original after");
        assertThat(value(modern, "target_label")).isEqualTo("Original target");
        assertThat(value(modern, "admin_name")).isEqualTo("Original actor");
        var snapshot = jdbc.queryForList("SELECT * FROM auth_schema.admin_audit_logs ORDER BY id");
        migration.execute(dataSource);
        assertThat(jdbc.queryForList("SELECT * FROM auth_schema.admin_audit_logs ORDER BY id")).isEqualTo(snapshot);
    }

    @Test
    void filtersTabBeforePaginationEvenWhenOtherTabsHaveNewerLogs() {
        UUID actor = user("Quản trị viên");
        UUID userLog = log(actor, actor, "CHANGE_ROLE", "USER", "ROLE_USER", "2026-01-01T01:00:00Z");
        log(actor, null, "BROADCAST_NOTIFICATION", "NOTIFICATION", "Thông báo", "2026-01-02T01:00:00Z");
        log(actor, UUID.randomUUID(), "UPLOAD_AI_DOCUMENT", "AI_DOCUMENT", "Tài liệu", "2026-01-03T01:00:00Z");

        var page = logs.findByTargetTypeOrderByCreatedAtDesc("USER", PageRequest.of(0, 1));

        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent()).singleElement().satisfies(log -> assertThat(log.getId()).isEqualTo(userLog));
    }

    private UUID user(String name) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO auth_schema.users (id, email, password_hash, full_name) VALUES (?, ?, 'test-only', ?)",
                id, id + "@mindcare.test", name);
        return id;
    }

    private UUID log(UUID actor, UUID target, String action, String type, String detail, String time) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO auth_schema.admin_audit_logs (id, admin_user_id, action, target_type, target_id, detail, created_at) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?::timestamptz)", id, actor, action, type, target == null ? null : target.toString(), detail, time);
        return id;
    }

    private String value(UUID id, String column) {
        return jdbc.queryForObject("SELECT " + column + " FROM auth_schema.admin_audit_logs WHERE id=?", String.class, id);
    }
}
