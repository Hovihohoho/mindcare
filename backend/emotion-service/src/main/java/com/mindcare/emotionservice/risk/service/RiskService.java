package com.mindcare.emotionservice.risk.service;

import com.mindcare.emotionservice.risk.dto.RiskAlertResponse;
import com.mindcare.emotionservice.shared.dto.CursorPageResponse;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.List;
import java.util.UUID;

// Khai báo các nghiệp vụ phân tích, truy xuất và cập nhật cảnh báo.
public interface RiskService {

    // Phân tích rủi ro từ đúng kết quả đánh giá người dùng đang xem.
    Optional<RiskAlertResponse> analyzeRisk(UUID userId, UUID resultId);
    // Phân tích rủi ro từ một kết quả đánh giá cụ thể.
    Optional<RiskAlertResponse> analyzeAssessmentResult(UUID userId,
            com.mindcare.emotionservice.assessment.dto.AssessmentResultResponse result);
    // Phân tích chỉ số sức khỏe và tạo các cảnh báo cần thiết.
    List<RiskAlertResponse> analyzeHealthBenchmarks(UUID userId);

    // Lấy một cảnh báo thuộc người dùng.
    RiskAlertResponse getAlert(UUID userId, UUID alertId);

    // Lấy lịch sử cảnh báo theo khoảng thời gian và cursor.
    CursorPageResponse<RiskAlertResponse> getAlerts(
            UUID userId,
            OffsetDateTime from,
            OffsetDateTime to,
            String cursor,
            int limit
    );

    // Ghi nhận cảnh báo đã được thông báo.
    void markAlertNotified(UUID alertId);
}
