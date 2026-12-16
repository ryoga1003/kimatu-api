-- サブスク管理アプリ用テーブル
-- subscriptions の列を変更した場合は、先に DROP TABLE IF EXISTS subscriptions; を実行してください。
CREATE TABLE IF NOT EXISTS users (
                                     user_id    BIGSERIAL PRIMARY KEY,
                                     username   VARCHAR(50)  NOT NULL UNIQUE,
    password   VARCHAR(100) NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS subscriptions (
                                             id             BIGSERIAL PRIMARY KEY,
                                             user_id        BIGINT       NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    service_name   VARCHAR(100) NOT NULL,
    amount         INTEGER      NOT NULL CHECK (amount >= 0),
    billing_months INTEGER      NOT NULL CHECK (billing_months BETWEEN 1 AND 60),
    start_date     DATE         NOT NULL,   -- 基準日(登録日)。次回更新日はここから計算する
    category       VARCHAR(50),
    memo           VARCHAR(500),
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions (user_id);