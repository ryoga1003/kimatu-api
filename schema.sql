-- サブスク管理アプリ用テーブル（spring.sql.init.mode=never のため手動で実行してください）
CREATE TABLE IF NOT EXISTS users (
    user_id    BIGSERIAL PRIMARY KEY,
    username   VARCHAR(50)  NOT NULL UNIQUE,
    password   VARCHAR(100) NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id                 BIGSERIAL PRIMARY KEY,
    user_id            BIGINT       NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    service_name       VARCHAR(100) NOT NULL,
    amount             INTEGER      NOT NULL CHECK (amount >= 0),
    billing_cycle      VARCHAR(10)  NOT NULL CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
    next_billing_date  DATE         NOT NULL,
    category           VARCHAR(50),
    memo               VARCHAR(500),
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_next
    ON subscriptions (user_id, next_billing_date);
