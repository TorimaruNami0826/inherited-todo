# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

Node.js + Express による TODO 管理アプリ。バックエンド API とシングルページの HTML フロントエンドで構成される。データは PostgreSQL で永続化する。

## コマンド

```bash
npm install          # 初回セットアップ
npm start            # 本番起動（node src/index.js）
npm run dev          # 開発起動（nodemon による自動リロード）
npm test             # テスト全件実行
npm run test:watch   # ウォッチモードでテスト実行
npm run test:coverage  # カバレッジ計測（lines/functions: 70%以上、branches: 60%以上）
npm run test:ci      # CI用テスト実行
```

ポートのデフォルトは `3000`。変更は `PORT=8080 npm start`。

## アーキテクチャ

```
src/index.js                エントリポイント。ミドルウェア設定・静的ファイル配信・ルートのマウントを行う
src/api/todo-handler.js     /todos の CRUD ルーター。全 API ロジックが集約されている
src/database/connection.js  PostgreSQL 接続プールを管理するモジュール
public/index.html           フロントエンド。fetch API で /todos エンドポイントを直接呼び出す（ビルド不要）
db/migrations/              SQL マイグレーションファイル。001_create_todos.sql でテーブルとトリガーを定義
```

リクエストの流れ：ブラウザ → `GET /` → `public/index.html` → fetch `/todos/*` → `src/api/todo-handler.js` → `src/database/connection.js` → PostgreSQL

フロントエンドは UI ライブラリ・バンドラを使わず、バニラ JS で DOM を直接操作する。

## コーディング規約

- **コメントは英語**で記述する（既存コードに合わせる）
- **エラーハンドリングは必ず実装する**
  - バックエンド：バリデーション失敗は `400`、リソース未存在は `404`、サーバーエラーは `500` を `{ error: "..." }` 形式で返す
  - フロントエンド：fetch の `!res.ok` を必ず確認し、`#error-msg` 要素にメッセージを表示する
- **DB アクセスはすべて `src/database/connection.js` のプールを経由する**
- **SQL はパラメータ化クエリ（`$1`, `$2`, ...）を使用する**（SQLインジェクション対策）
- `INSERT` では `RETURNING *` を使い、採番された `id` を含むレコードをレスポンスで返す
- `DELETE` では `result.rowCount` を確認し、0件の場合は `404` を返す

## テスト

テストフレームワークは **Jest**。テストファイルは `__tests__/` 以下に配置する（`*.test.js`）。

- カバレッジ閾値：lines/functions 70%以上、branches 60%以上（`jest.config.js` で設定）
- テスト環境：`node`（`jest.config.js` の `testEnvironment`）
