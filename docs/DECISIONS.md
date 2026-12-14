# DECISIONS.md — 設計判断ログ・Non-Goals・技術的負債バックログ

本書は本プロジェクトにおける主要な設計上の意思決定、意図的に実装しない範囲（Non-Goals）、および段階的に解消すべき技術的負債バックログを管理します。

---

## 1. 判明している設計判断（Architecture Decisions）

### ADR-001: Python/SQLite 構成からブラウザ完結型 React SPA への刷新
- **背景・経緯**：初期コミットでは Python（Flask + SQLite）構成で開発されていたが、コミット `f9de936` にて React 19 + TypeScript + Vite 8 + Zustand（`localStorage` 永続化）によるフロントエンド単体SPAへ全面刷新された。
- **結果**：ローカルDBサーバーの起動が不要となり、静的ホスティングやローカル起動のみで動作する軽量構成となった。バックアップは設定画面のJSONエクスポート／インポートで担保する。

### ADR-002: APIキーのローカル分離保持とバックアップJSONへの混入防止
- **判断**：YouTube Data API v3 キーはコードや設定ファイルに含めず、ブラウザ上の設定画面から `youtube-song-manager-app` ストアへ保存する。一方、JSONエクスポート機能はデータ（`youtube-song-manager-data`）とビュー設定（`youtube-song-manager-views`）のみを出力する。
- **理由**：バックアップJSONファイルの共有や保存時にAPIキーが誤って外部流出するリスクを防ぐため。

### ADR-003: ロールアップ・統計指標（上位70%・回/日・流行関数）の描画時ハイドレーション
- **判断**：経過日数に依存する `回/日` や曲追加で変動する `上位70%`・`流行関数` はストアに永続化せず、`hydrateSong` / `hydrateSinger`（`src/utils/dataStoreUtils.ts`）で描画・フィルタ実行時に都度算出する。
- **理由**：データ更新漏れによる計算値の陳腐化・不整合を防ぎ、永続化スキーマを正規化状態に保つため。

### ADR-004: 複数YouTube動画の単一曲レコードへの統合モデル
- **判断**：同一楽曲のMV・音源等の複数動画を統合する際、`Song.id` に動画IDをカンマ区切りで連結保持し、`urls` に全URL、`views` に再生数合計、`releaseDate` に最古の公開日を格納、曲名 `title` はユーザー再入力用に空文字で初期化する。

---

## 2. Non-Goals（意図的に実装しない機能）

> **注意**：AIエージェントは、ユーザーの明示的な指示・承認なしに以下の Non-Goals を実装してはなりません。

### コード構造から確定している現行前提
- バックエンドサーバー・RDB（SQLite等）への依存（現在は完全クライアントサイド `localStorage` 完結構成）

### ユーザー確認待ち（要ユーザー追記）
コードからは「未実装（今後追加予定）」か「意図的な非実装（Non-Goals）」かを判別できない項目は推測で記載していません。必要に応じて以下へ追記してください：
- [ ] （例：モバイル縦画面向けの専用レスポンシブUIは対象外とするか？）
- [ ] （例：YouTube OAuth ログインや再生リスト同期は実装しない方針か？）
- [ ] （例：クラウド同期機能は持たずJSON入出力のみとするか？）

---

## 3. セキュリティ・技術的負債バックログ（Phase 4 棚卸し結果）

ガードレール移行時は「非破壊ファースト・フェーズ分離」原則に基づき既存コードを変更していません。以下の項目は機能追加とは混ぜず、別セッション（`cleanup_and_split` スキル等）で優先度順に解消してください。

### 【最優先：セキュリティ運用確認】
- [ ] **Git過去履歴（`91bd1a1`）に残存する旧APIキーの失効確認**：現行コードからは完全に除去済みだが、旧Python版コミット履歴にキー記録が残っているため、Google Cloud Console 側でのキー削除・再発行を完了させること。リポジトリをPublic公開する場合は履歴クリーン化（`git filter-repo` 等）を実施すること。

### 【優先度 高（P1）：300行超の肥大化コンポーネント分割】
- [x] `src/components/YouTubeSearch.tsx`：API取得・類似候補グルーピング・警告判定を `src/utils/youtubeSearchUtils.ts` へ、比較モーダルを `src/components/SimilarityCompareModal.tsx` へ分割完了（全ファイル300行以内化）。
- [x] `src/components/LinkedDB.tsx`：ビューデータのフィルタ／検索／ソート処理を `src/utils/dataStoreUtils.ts`（`processLinkedViewData`）へ、カラム設定サイドパネルを `src/components/LinkedDBSettingsPanel.tsx` へ分割完了（全ファイル300行以内化）。

### 【優先度 中（P2）：Lint警告・未使用変数・未接続プロパティの整理】
- [x] `src/components/Settings.tsx`：`catch` の未使用引数 `err`（Oxlint `no-unused-vars` 警告）を解消。
- [x] `src/components/YouTubeSearch.tsx`：`commitMerge` 内の未使用ローカル変数 `minScore` を削除。
- [ ] 未使用・未接続の型定義プロパティの方針決定（既存 `localStorage` / バックアップJSON互換性保護のため保留中）：
  - `Song.excludedFromYTSearch`（`src/types/index.ts`：現在は `dataStore.excludedVideoIds` で除外管理）
  - `FilterCondition.operator` の `'notEmpty' | 'isEmpty'`（`FilterSortBuilder.tsx` / `dataStoreUtils.ts` で未接続）
  - `ColumnSetting.width`（`DataTable.tsx` で未適用）
  - `extractVersions()` 戻り値の `isShort`, `isFirstTake`（`src/utils/youtube.ts` で未参照）

### 【優先度 低（P3）：テンプレート残骸・メタ情報のクリーンアップ】
- [x] 未使用のVite初期テンプレート画像の削除：`src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg`
- [x] 冗長な型パッケージ `@types/uuid` の削除（`uuid` v14 内蔵型へ統一）
- [ ] `package.json` の `"name": "tmp_vite"` および `index.html` の `<title>tmp_vite</title>` を正式名称（`song-manager` / `Song Manager`）へ統一（※ブラウザタブ表示が変わる外部可視変更のため保留）
- [x] 初期実装時のプロンプト由来英語メモコメント（`App.tsx`, `MainDB.tsx`, `DataTable.tsx`, `dataStore.ts`, `types/index.ts`, `dataStoreUtils.ts`）の整理
