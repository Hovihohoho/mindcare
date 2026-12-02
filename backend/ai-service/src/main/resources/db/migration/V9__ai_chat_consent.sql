CREATE TABLE ai_chat_consents (
    user_id UUID PRIMARY KEY,
    policy_version VARCHAR(40) NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
