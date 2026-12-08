# サブスク管理アプリ（kimatu-api）

Spring Boot + MyBatis + PostgreSQL + JWT で作成した、認証機能つきのサブスク管理アプリです。
画面は MPA（ページ遷移型）で作り、データ操作は REST API（`/api/...`）で行います。

## 機能

- 認証：ユーザー登録／ログイン／ログアウト（BCrypt によるパスワードハッシュ + JWT）
- サブスクの CRUD（一覧・登録・編集・削除）
- 月額換算・年額換算の集計
- 次回更新日が近いサブスクの強調表示

## セットアップ

1. PostgreSQL に新しいデータベースを作り、`schema.sql` を実行します。
2. 環境変数を設定します。

| 変数 | 例 |
|---|---|
| DATABASE_HOST | localhost |
| DATABASE_PORT | 5432 |
| DATABASE_NAME | subscription |
| DATABASE_USER | postgres |
| DATABASE_PASSWORD | (任意) |
| JWT_SECRET | `openssl rand -base64 32` の出力 |
| JWT_EXPIRATION | 3600000（省略可、ミリ秒） |

3. 起動します。

```bash
./mvnw spring-boot:run
```

4. ブラウザで http://localhost:8080 を開きます。

## API 一覧

| メソッド | パス | 認証 | 内容 |
|---|---|---|---|
| POST | /api/auth/register | 不要 | ユーザー登録（トークンを返す） |
| POST | /api/auth/login | 不要 | ログイン（トークンを返す） |
| GET | /api/auth/me | 必要 | ログイン中のユーザー情報 |
| GET | /api/subscriptions | 必要 | 自分のサブスク一覧 |
| GET | /api/subscriptions/summary | 必要 | 月額・年額の集計 |
| POST | /api/subscriptions | 必要 | 登録 |
| GET | /api/subscriptions/{id} | 必要 | 1件取得 |
| PUT | /api/subscriptions/{id} | 必要 | 更新 |
| DELETE | /api/subscriptions/{id} | 必要 | 削除 |

認証が必要な API には `Authorization: Bearer <token>` ヘッダーを付けてください。

### リクエスト例

```json
POST /api/subscriptions
{
  "serviceName": "Netflix",
  "amount": 1490,
  "billingCycle": "MONTHLY",
  "nextBillingDate": "2026-12-10",
  "category": "動画",
  "memo": "スタンダードプラン"
}
```

billingCycle は `MONTHLY`（月払い）または `YEARLY`（年払い）です。

## 画面（MPA）

| ファイル | 内容 |
|---|---|
| login.html | ログイン |
| register.html | 新規登録 |
| index.html | ダッシュボード（集計・一覧・削除） |
| form.html | 登録・編集フォーム |
