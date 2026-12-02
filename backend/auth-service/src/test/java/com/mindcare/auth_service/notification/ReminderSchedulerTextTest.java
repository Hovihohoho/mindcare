package com.mindcare.auth_service.notification;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.util.ReflectionTestUtils;

class ReminderSchedulerTextTest {
    private final ReminderScheduler scheduler = new ReminderScheduler(null, null, null, null, null, null);

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "SELF_CARE|Một hoạt động nhỏ cho chính mình|Kế hoạch tự chăm sóc của bạn vẫn đang chờ. Không sao nếu hôm nay bạn chỉ làm một bước nhỏ.",
            "DAILY_CHECK_IN|Một phút cho cảm xúc hôm nay|Bạn đang cảm thấy thế nào? Hãy ghi nhận khi bạn thấy phù hợp.",
            "STRESS_THREE_DAY|Một lời hỏi thăm cho hôm nay|Ba ngày dữ liệu gần đây có tín hiệu cần được quan tâm. Hôm nay bạn cảm thấy thế nào?",
            "STRESS_WEEKLY_SUMMARY|Tổng kết stress tuần qua|Tuần qua có dữ liệu trong 7 ngày, 3 ngày có tín hiệu stress cao. Hãy xem lại cảm nhận của bạn."
    })
    void preservesVietnameseInEveryReminderTemplate(String type, String title, String message) {
        var status = new ReminderCompletionClient.Status(false, false, true, 7, 3, null);
        assertThat((String) ReflectionTestUtils.invokeMethod(scheduler, "title", type)).isEqualTo(title);
        assertThat((String) ReflectionTestUtils.invokeMethod(scheduler, "message", type, status)).isEqualTo(message);
    }
}
