ALTER TABLE emotion_schema.self_care_plans
    DROP CONSTRAINT uq_self_care_plan_user,
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';

ALTER TABLE emotion_schema.self_care_plans
    ADD CONSTRAINT ck_self_care_plan_status CHECK (status IN ('ACTIVE', 'PAUSED', 'ARCHIVED'));

CREATE UNIQUE INDEX uq_self_care_active_template_per_user
    ON emotion_schema.self_care_plans (user_id, template_code)
    WHERE status = 'ACTIVE' AND template_code IS NOT NULL;

CREATE INDEX idx_self_care_plans_user_status
    ON emotion_schema.self_care_plans (user_id, status, created_at);
