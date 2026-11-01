ALTER TABLE auth_schema.reminder_preferences
    ADD COLUMN adaptive_wake_enabled BOOLEAN NOT NULL DEFAULT FALSE;
