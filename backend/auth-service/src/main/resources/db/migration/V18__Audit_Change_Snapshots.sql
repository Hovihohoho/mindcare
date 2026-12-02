ALTER TABLE auth_schema.admin_audit_logs
    ADD COLUMN admin_name VARCHAR(255),
    ADD COLUMN admin_email VARCHAR(255),
    ADD COLUMN target_label TEXT,
    ADD COLUMN before_value TEXT,
    ADD COLUMN after_value TEXT;

UPDATE auth_schema.admin_audit_logs AS log
SET admin_name = actor.full_name, admin_email = actor.email
FROM auth_schema.users AS actor
WHERE log.admin_user_id = actor.id;
