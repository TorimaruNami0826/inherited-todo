# アーキテクチャ設計書

## 1. システム概要

Node.js + Express による TODO 管理アプリ。バックエンド API とシングルページの HTML フロントエンドで構成される。データは PostgreSQL で永続化する。

リクエストの流れ：
```
ブラウザ → GET / → public/index.html → fetch /todos/* → src/api/todo-handler.js → src/database/connection.js → PostgreSQL
```

---

## 2. ディレクトリ構成と各ファイルの役割

```
inherited-todo/
├── src/
│   ├── index.js                  エントリポイント。ミドルウェア設定・静的ファイル配信・ルートのマウントを行う
│   ├── api/
│   │   └── todo-handler.js       /todos の CRUD ルーター。全APIロジックが集約されている
│   └── database/
│       └── connection.js         PostgreSQL 接続プールを管理するモジュール
├── public/
│   └── index.html                フロントエンド。バニラJSで fetch API を呼び出す（ビルド不要）
├── db/
│   └── migrations/
│       └── 001_create_todos.sql  todos テーブルの作成と updated_at 自動更新トリガーの定義
├── .env.example                  環境変数のテンプレート
└── jest.config.js                Jest テスト設定
```

---

## 3. API エンドポイント一覧

| メソッド | パス         | 説明                                               | 成功時ステータス |
|----------|--------------|----------------------------------------------------|------------------|
| GET      | /todos       | 全TODOを取得（?completed=true/false でフィルタ可） | 200              |
| GET      | /todos/:id   | 指定IDのTODOを1件取得                              | 200              |
| POST     | /todos       | 新しいTODOを作成（title 必須）                     | 201              |
| PATCH    | /todos/:id   | 指定IDのTODOを更新（title / completed を変更可）   | 200              |
| DELETE   | /todos/:id   | 指定IDのTODOを削除                                 | 204              |

### エラーレスポンス共通仕様

| ステータス | 発生条件                        |
|------------|---------------------------------|
| 400        | title が空・更新フィールドなし  |
| 404        | 指定IDのTODOが存在しない        |
| 500        | サーバー内部エラー              |

---

## 4. DB スキーマ

### todos テーブル

| カラム名   | 型          | 制約                      | 説明                     |
|------------|-------------|---------------------------|--------------------------|
| id         | BIGSERIAL   | PRIMARY KEY               | 自動採番ID               |
| title      | TEXT        | NOT NULL                  | TODOのタイトル           |
| completed  | BOOLEAN     | NOT NULL / DEFAULT false  | 完了フラグ               |
| created_at | TIMESTAMPTZ | NOT NULL / DEFAULT NOW()  | 作成日時                 |
| updated_at | TIMESTAMPTZ | NOT NULL / DEFAULT NOW()  | 更新日時（自動更新）     |

`updated_at` はトリガー関数 `update_updated_at()` により UPDATE 時に自動で現在時刻に更新される。

---

## 5. 環境変数一覧

| 変数名      | デフォルト値 | 説明                     |
|-------------|-------------|--------------------------|
| DB_HOST     | localhost   | PostgreSQL ホスト名      |
| DB_PORT     | 5432        | PostgreSQL ポート番号    |
| DB_NAME     | todo_db     | データベース名           |
| DB_USER     | todo_user   | データベースユーザー名   |
| DB_PASSWORD | todo_password | データベースパスワード |
| PORT        | 3000        | Express サーバーのポート |
