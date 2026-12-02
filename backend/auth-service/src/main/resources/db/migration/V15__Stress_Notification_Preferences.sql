ALTER TABLE auth_schema.reminder_preferences
    DROP CONSTRAINT ck_reminder_type;

ALTER TABLE auth_schema.reminder_preferences
    ADD CONSTRAINT ck_reminder_type CHECK (reminder_type IN (
        'DAILY_CHECK_IN', 'SELF_CARE', 'STRESS_THREE_DAY', 'STRESS_WEEKLY_SUMMARY'
    ));
