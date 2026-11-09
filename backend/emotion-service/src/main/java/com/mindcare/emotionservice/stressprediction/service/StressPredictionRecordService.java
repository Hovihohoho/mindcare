package com.mindcare.emotionservice.stressprediction.service;

import com.mindcare.emotionservice.stressprediction.dto.StoreStressPredictionRequest;
import com.mindcare.emotionservice.stressprediction.dto.StressPredictionRecordResponse;
import com.mindcare.emotionservice.stressprediction.entity.PmdataStressPredictionEntity;
import com.mindcare.emotionservice.stressprediction.repository.PmdataStressPredictionRepository;
import com.mindcare.emotionservice.stressprediction.event.StressPredictionAlertEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StressPredictionRecordService {
    private final PmdataStressPredictionRepository repository;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    // Tạo mới hoặc cập nhật kết quả theo người dùng, ngày dữ liệu và phiên bản mô hình.
    @Transactional
    public StressPredictionRecordResponse store(UUID userId, StoreStressPredictionRequest request) {
        PmdataStressPredictionEntity prediction = repository
                .findByUserIdAndFeatureDateAndModelVersion(userId, request.featureDate(), request.modelVersion())
                .orElseGet(() -> new PmdataStressPredictionEntity(userId, request));
        prediction.update(request);
        prediction = repository.saveAndFlush(prediction);
        if (prediction.requiresNewNotification()) {
            events.publishEvent(new StressPredictionAlertEvent(prediction.getId(), userId,
                    prediction.getFeatureDate(), prediction.getStressScore(), prediction.getAlertLevel()));
        }
        return response(prediction);
    }

    // Lấy kết quả dự đoán mới nhất của người dùng, nếu có.
    @Transactional(readOnly = true)
    public Optional<StressPredictionRecordResponse> latest(UUID userId) {
        return repository.findFirstByUserIdOrderByFeatureDateDescUpdatedAtDesc(userId).map(this::response);
    }

    // Lấy lịch sử gần đây để client hiển thị theo ngày và tổng hợp theo tuần.
    @Transactional(readOnly = true)
    public java.util.List<StressPredictionRecordResponse> history(UUID userId, int days) {
        LocalDate today = LocalDate.now(clock);
        return repository.findByUserIdAndFeatureDateBetweenOrderByFeatureDateDescUpdatedAtDesc(
                        userId, today.minusDays(days - 1L), today)
                .stream()
                // Một ngày có thể có bản ghi của nhiều phiên bản model; chỉ trả bản ghi mới nhất.
                .collect(Collectors.toMap(PmdataStressPredictionEntity::getFeatureDate, value -> value,
                        (first, ignored) -> first, java.util.LinkedHashMap::new))
                .values().stream()
                .map(this::response)
                .toList();
    }

    // Ghi nhận điểm và thời gian thông báo nếu điểm mới cao hơn điểm đã ghi nhận.
    @Transactional
    public void markNotified(UUID predictionId, int score) {
        repository.findById(predictionId).ifPresent(prediction -> {
            if (prediction.getNotifiedScore() == null || score > prediction.getNotifiedScore()) {
                prediction.markNotified(score, OffsetDateTime.now(clock));
            }
        });
    }

    // Đề xuất check-in buổi sáng nếu điểm dự đoán từ dữ liệu hôm qua đạt ít nhất 4.
    @Transactional(readOnly = true)
    public boolean hasThreeConsecutiveHighDays(UUID userId, LocalDate today) {
        LocalDate end = today.minusDays(1);
        Map<LocalDate, PmdataStressPredictionEntity> byDate = repository
                .findByUserIdAndFeatureDateBetweenOrderByFeatureDateDescUpdatedAtDesc(userId, end.minusDays(2), end)
                .stream().collect(Collectors.toMap(PmdataStressPredictionEntity::getFeatureDate, value -> value,
                        (first, ignored) -> first));
        return java.util.stream.Stream.of(end, end.minusDays(1), end.minusDays(2))
                .map(byDate::get).allMatch(value -> value != null && value.getStressScore() >= 4);
    }

    @Transactional(readOnly = true)
    public WeeklyStressSummary weeklySummary(UUID userId, LocalDate today) {
        LocalDate end = today.minusDays(1);
        Map<LocalDate, PmdataStressPredictionEntity> byDate = repository
                .findByUserIdAndFeatureDateBetweenOrderByFeatureDateDescUpdatedAtDesc(userId, end.minusDays(6), end)
                .stream().collect(Collectors.toMap(PmdataStressPredictionEntity::getFeatureDate, value -> value,
                        (first, ignored) -> first));
        int days = byDate.size();
        int highDays = (int) byDate.values().stream().filter(value -> value.getStressScore() >= 4).count();
        Integer average = days == 0 ? null : (int) Math.round(byDate.values().stream().mapToInt(PmdataStressPredictionEntity::getStressScore).average().orElseThrow());
        return new WeeklyStressSummary(days, highDays, average);
    }

    public record WeeklyStressSummary(int observedDays, int highDays, Integer averageScore) {}

    // Chuyển entity thành DTO để trả về client.
    private StressPredictionRecordResponse response(PmdataStressPredictionEntity value) {
        return new StressPredictionRecordResponse(
                value.getId(), value.getFeatureDate(), value.getTimezone(), value.getFeatureVersion(),
                value.getStressScore(), value.getRelativeLevel(), value.getConfidence(), value.getModelVersion(),
                value.getAlertLevel(), value.isNotificationRequired(), value.getNotifiedAt(),
                value.getCreatedAt(), value.getUpdatedAt());
    }
}
