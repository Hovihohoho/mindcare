ALTER TABLE auth_schema.user_sessions
    ADD COLUMN IF NOT EXISTS refresh_token_hash VARCHAR(64),
    ADD COLUMN IF NOT EXISTS refresh_expires_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS ux_user_sessions_refresh_token_hash
    ON auth_schema.user_sessions(refresh_token_hash)
    WHERE refresh_token_hash IS NOT NULL;
