package com.mindcare.emotionservice.stressprediction.repository;

import com.mindcare.emotionservice.stressprediction.entity.PmdataStressPredictionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PmdataStressPredictionRepository extends JpaRepository<PmdataStressPredictionEntity, UUID> {
    // Tìm kết quả theo người dùng, ngày dữ liệu và phiên bản mô hình.
    Optional<PmdataStressPredictionEntity> findByUserIdAndFeatureDateAndModelVersion(
            UUID userId, LocalDate featureDate, String modelVersion);

    // Lấy kết quả mới nhất theo ngày dữ liệu, rồi theo thời gian cập nhật.
    Optional<PmdataStressPredictionEntity> findFirstByUserIdOrderByFeatureDateDescUpdatedAtDesc(UUID userId);

    // Lấy kết quả trong khoảng ngày của người dùng, sắp xếp mới nhất trước.
    List<PmdataStressPredictionEntity> findByUserIdAndFeatureDateBetweenOrderByFeatureDateDescUpdatedAtDesc(
            UUID userId, LocalDate from, LocalDate to);
}
