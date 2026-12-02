-- Resolve readable identities for records written before snapshots were introduced.
UPDATE auth_schema.admin_audit_logs AS log
SET admin_name = COALESCE(log.admin_name, actor.full_name),
    admin_email = COALESCE(log.admin_email, actor.email)
FROM auth_schema.users AS actor
WHERE log.admin_user_id = actor.id;

UPDATE auth_schema.admin_audit_logs AS log
SET target_label = 'Người dùng / ' || target.full_name || ' (' || target.email || ')' ||
    CASE log.action
        WHEN 'CHANGE_ROLE' THEN ' / Vai trò'
        WHEN 'LOCK_USER' THEN ' / Trạng thái'
        WHEN 'UNLOCK_USER' THEN ' / Trạng thái'
        ELSE ''
    END
FROM auth_schema.users AS target
WHERE log.target_type = 'USER' AND log.target_id = target.id::text AND log.target_label IS NULL;

-- Deleted accounts can still have an email in their old deletion detail.
UPDATE auth_schema.admin_audit_logs
SET target_label = 'Người dùng / ' || split_part(detail, ' (', 1)
WHERE target_type = 'USER' AND action = 'DELETE_USER' AND target_label IS NULL AND detail LIKE '%@%';

UPDATE auth_schema.admin_audit_logs
SET target_label = CASE target_type
        WHEN 'ASSESSMENT' THEN 'Nội dung / Bài đánh giá / '
        WHEN 'AI_DOCUMENT' THEN 'Tài liệu AI / '
        WHEN 'NOTIFICATION' THEN 'Thông báo / '
    END || detail
WHERE target_label IS NULL AND detail IS NOT NULL
    AND target_type IN ('ASSESSMENT', 'AI_DOCUMENT', 'NOTIFICATION');

UPDATE auth_schema.admin_audit_logs
SET after_value = CASE action
    WHEN 'CHANGE_ROLE' THEN CASE detail WHEN 'ROLE_ADMIN' THEN 'Quản trị viên' WHEN 'ROLE_USER' THEN 'Người sử dụng' END
    WHEN 'LOCK_USER' THEN 'Đã khóa'
    WHEN 'UNLOCK_USER' THEN 'Hoạt động'
    WHEN 'DELETE_USER' THEN 'Đã xóa tài khoản'
    WHEN 'PUBLISH_ASSESSMENT' THEN 'Đã xuất bản'
    WHEN 'ARCHIVE_ASSESSMENT' THEN 'Đã lưu trữ'
    WHEN 'DELETE_ASSESSMENT' THEN 'Đã xóa khỏi danh mục'
    WHEN 'DELETE_AI_DOCUMENT' THEN 'Đã xóa tài liệu'
    WHEN 'BROADCAST_NOTIFICATION' THEN 'Đã gửi: ' || detail
    END
WHERE after_value IS NULL;

-- Only recover a previous value from an earlier audit of the SAME field.
-- Never assume the old value is the opposite of the new one (no-op changes exist).
WITH history AS (
    SELECT id, created_at,
        lag(created_at) OVER field_history AS previous_time,
        lag(after_value) OVER field_history AS previous_value
    FROM auth_schema.admin_audit_logs
    WHERE target_id IS NOT NULL AND action IN (
        'CHANGE_ROLE', 'LOCK_USER', 'UNLOCK_USER', 'PUBLISH_ASSESSMENT', 'ARCHIVE_ASSESSMENT')
    WINDOW field_history AS (PARTITION BY target_type, target_id,
        CASE WHEN action = 'CHANGE_ROLE' THEN 'role' ELSE 'status' END
        ORDER BY created_at, id)
)
UPDATE auth_schema.admin_audit_logs AS log
SET before_value = history.previous_value
FROM history
WHERE log.id = history.id AND log.before_value IS NULL
    AND history.previous_time < history.created_at AND history.previous_value IS NOT NULL;

UPDATE auth_schema.admin_audit_logs
SET before_value = 'Chưa gửi'
WHERE action = 'BROADCAST_NOTIFICATION' AND before_value IS NULL;
