package com.mindcare.emotionservice.risk.repository;

import com.mindcare.emotionservice.risk.entity.PsychologicalAlertLogEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

// Truy cập các bản ghi cảnh báo rủi ro trong database.
public interface PsychologicalAlertLogRepository extends JpaRepository<PsychologicalAlertLogEntity, UUID> {

    // Lấy cảnh báo chưa thông báo và chưa xóa, cũ nhất trước.
    List<PsychologicalAlertLogEntity> findByNotifiedFalseAndDeletedAtIsNullOrderByCreatedAtAsc(Pageable pageable);

    // Tìm cảnh báo chưa xóa theo ID và người sở hữu.
    Optional<PsychologicalAlertLogEntity> findByIdAndUserIdAndDeletedAtIsNull(UUID id, UUID userId);

    // Tìm cảnh báo chưa xóa theo ID.
    Optional<PsychologicalAlertLogEntity> findByIdAndDeletedAtIsNull(UUID id);

    // Tra cứu cảnh báo được tạo từ đúng một kết quả sàng lọc, không suy diễn từ kết quả gần nhất.
    Optional<PsychologicalAlertLogEntity> findFirstByUserIdAndSourceResultIdAndDeletedAtIsNullOrderByCreatedAtDesc(
            UUID userId,
            UUID sourceResultId
    );

    // Kiểm tra cảnh báo cùng khóa đã tồn tại kể từ thời điểm chỉ định.
    boolean existsByUserIdAndDeduplicationKeyAndDeletedAtIsNullAndCreatedAtGreaterThanEqual(
            UUID userId,
            String deduplicationKey,
            OffsetDateTime createdAfter
    );

    // Lấy lịch sử cảnh báo theo thời gian, phân trang bằng cursor và mới nhất trước.
    @Query("""
            SELECT alert FROM PsychologicalAlertLogEntity alert
            WHERE alert.userId = :userId
              AND alert.deletedAt IS NULL
              AND alert.createdAt >= :from
              AND alert.createdAt < :to
              AND (:hasCursor = FALSE
                   OR alert.createdAt < :cursorCreatedAt
                   OR (alert.createdAt = :cursorCreatedAt AND alert.id < :cursorId))
            ORDER BY alert.createdAt DESC, alert.id DESC
            """)
    List<PsychologicalAlertLogEntity> findHistory(
            @Param("userId") UUID userId,
            @Param("from") OffsetDateTime from,
            @Param("to") OffsetDateTime to,
            @Param("hasCursor") boolean hasCursor,
            @Param("cursorCreatedAt") OffsetDateTime cursorCreatedAt,
            @Param("cursorId") UUID cursorId,
            Pageable pageable
    );
}
