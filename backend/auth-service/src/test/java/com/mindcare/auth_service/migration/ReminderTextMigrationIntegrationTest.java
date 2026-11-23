package com.mindcare.auth_service.migration;

import static org.assertj.core.api.Assertions.assertThat;

import com.mindcare.auth_service.support.AbstractPostgreSqlIntegrationTest;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class ReminderTextMigrationIntegrationTest extends AbstractPostgreSqlIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private DataSource dataSource;

    @Test
    void repairsKnownTemplatesAndPreservesCountsMetadataAndCustomText() {
        UUID userId = UUID.randomUUID();
        jdbc.update("INSERT INTO auth_schema.users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)",
                userId, userId + "@mindcare.test", "test-only", "Reminder Test");
        UUID selfCare = insert(userId, "SELF_CARE", "M?t ho?t ??ng nh? cho ch?nh m?nh",
                "K? ho?ch t? ch?m s?c c?a b?n v?n ?ang ch?. Kh?ng sao n?u h?m nay b?n ch? l?m m?t b??c nh?.");
        UUID checkIn = insert(userId, "DAILY_CHECK_IN", "M?t ph?t cho c?m x?c h?m nay",
                "B?n ?ang c?m th?y th? n?o? H?y ghi nh?n khi b?n th?y ph? h?p.");
        UUID stress = insert(userId, "STRESS_THREE_DAY", "M?t l?i h?i th?m cho h?m nay",
                "Ba ng?y d? li?u g?n ??y c? t?n hi?u c?n ???c quan t?m. H?m nay b?n c?m th?y th? n?o?");
        UUID weekly = insert(userId, "STRESS_WEEKLY_SUMMARY", "T?ng k?t stress tu?n qua",
                "Tu?n qua c? d? li?u trong 6 ng?y, 2 ng?y c? t?n hi?u stress cao. H?y xem l?i c?m nh?n c?a b?n.");
        UUID custom = insert(userId, "DAILY_CHECK_IN", "Bạn ổn không?", "Bạn có muốn chia sẻ?");
        var metadata = jdbc.queryForList("SELECT id, user_id, source_event_id, type, action_url, read_at, created_at "
                + "FROM auth_schema.notifications WHERE user_id = ? ORDER BY id", userId);

        var migration = new ResourceDatabasePopulator(
                new ClassPathResource("db/migration/V17__Repair_Reminder_Vietnamese_Text.sql"));
        migration.setSqlScriptEncoding("UTF-8");
        migration.execute(dataSource);

        assertText(selfCare, "Một hoạt động nhỏ cho chính mình",
                "Kế hoạch tự chăm sóc của bạn vẫn đang chờ. Không sao nếu hôm nay bạn chỉ làm một bước nhỏ.");
        assertText(checkIn, "Một phút cho cảm xúc hôm nay",
                "Bạn đang cảm thấy thế nào? Hãy ghi nhận khi bạn thấy phù hợp.");
        assertText(stress, "Một lời hỏi thăm cho hôm nay",
                "Ba ngày dữ liệu gần đây có tín hiệu cần được quan tâm. Hôm nay bạn cảm thấy thế nào?");
        assertText(weekly, "Tổng kết stress tuần qua",
                "Tuần qua có dữ liệu trong 6 ngày, 2 ngày có tín hiệu stress cao. Hãy xem lại cảm nhận của bạn.");
        assertText(custom, "Bạn ổn không?", "Bạn có muốn chia sẻ?");
        assertThat(jdbc.queryForList("SELECT id, user_id, source_event_id, type, action_url, read_at, created_at "
                + "FROM auth_schema.notifications WHERE user_id = ? ORDER BY id", userId)).isEqualTo(metadata);

        var repaired = jdbc.queryForList("SELECT * FROM auth_schema.notifications WHERE user_id = ? ORDER BY id", userId);
        migration.execute(dataSource);
        assertThat(jdbc.queryForList("SELECT * FROM auth_schema.notifications WHERE user_id = ? ORDER BY id", userId))
                .isEqualTo(repaired);
    }

    private UUID insert(UUID userId, String type, String title, String message) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO auth_schema.notifications "
                + "(id, user_id, source_event_id, type, title, message, action_url, read_at, created_at) "
                + "VALUES (?, ?, ?, ?, ?, ?, '/emotion', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                id, userId, UUID.randomUUID(), type, title, message);
        return id;
    }

    private void assertText(UUID id, String title, String message) {
        assertThat(jdbc.queryForObject("SELECT title FROM auth_schema.notifications WHERE id = ?", String.class, id))
                .isEqualTo(title);
        assertThat(jdbc.queryForObject("SELECT message FROM auth_schema.notifications WHERE id = ?", String.class, id))
                .isEqualTo(message);
    }
}
