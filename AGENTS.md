# AGENTS.md — Song Manager プロジェクト規約

このドキュメントは、AIエージェントおよび開発者が本リポジトリを編集する際の共通地図・絶対制約・実装規約を定義します。コードを変更する前に必ず本ファイルおよび `docs/` 配下のドキュメントを確認してください。

---

## 1. Project Core（地図と絶対制約）

### プロジェクト概要・種別
- **名称**：Song Manager（パッケージ仮名：`tmp_vite`）
- **種別**：`standard`（フロントエンド単体 SPA Webアプリ）
- **技術スタック**：React 19 + TypeScript (`~6.0.2`) + Vite 8 + Zustand (`localStorage` 永続化) + `@dnd-kit` + `lucide-react` + Oxlint
- **目的**：YouTube Data API v3 を用いた楽曲動画検索・類似動画の比較統合と、Notionライクなリレーション／ロールアップ／カスタムビュー（リンクドDB）を備えたブラウザ完結型の楽曲・歌手データベース管理。

### ディレクトリ構成
```text
.
├── AGENTS.md                 # AIエージェント共通規約・プロジェクト地図（本ファイル）
├── README.md                 # 英語版 README（国際標準ルート）
├── README.ja.md              # 日本語版 README
├── README.zh-CN.md           # 簡体字中国語版 README
├── index.html                # SPA エントリHTML
├── package.json              # 依存関係・スクリプト定義（dev / build / lint / preview）
├── vite.config.ts            # Vite 設定
├── .oxlintrc.json            # Oxlint 静的解析ルール
├── docs/
│   ├── SPEC.md               # 実装済み機能・データ構造・計算式の事実ベース仕様書
│   ├── DECISIONS.md          # 設計判断ログ・Non-Goals・技術的負債バックログ
│   └── VERIFY.md             # 変更後のスモークテスト・検証手順
├── public/
│   └── favicon.svg           # ファビコン
└── src/
    ├── main.tsx              # React マウントエントリ
    ├── App.tsx               # サイドバーナビゲーションと4画面ルーティング
    ├── App.css               # レイアウト骨格・共通ボタンクラス定義
    ├── index.css             # ダークモード配色CSS変数・フォーム基底スタイル
    ├── types/
    │   └── index.ts          # Song / Singer / YTVideoResult / ViewSetting 等の型定義
    ├── store/
    │   ├── appStore.ts       # アプリ設定（YouTube APIキー・現在ルート・検索語）
    │   ├── dataStore.ts      # 曲DB・歌手DB・除外動画IDリストのCRUD／統合処理
    │   └── viewStore.ts      # リンクドDBのカスタムビュー設定・並び順管理
    ├── utils/
    │   ├── dataStoreUtils.ts # 回/日・上位70%・流行関数算出およびビューデータ絞り込み処理
    │   ├── youtube.ts        # タイトル正規化・2-gram類似度スコア計算・動画時間変換
    │   └── youtubeSearchUtils.ts # YouTube API取得・類似候補グルーピング・誤統合警告判定
    └── components/
        ├── YouTubeSearch.tsx # YouTube検索画面・結果一覧・行操作ポップオーバー
        ├── SimilarityCompareModal.tsx # 類似候補の比較・統合モーダル
        ├── LinkedDB.tsx      # リンクドDB画面（初回設定・ビュータブDnD・テーブル表示）
        ├── LinkedDBSettingsPanel.tsx # リンクドDB用カラム表示/並び替え設定サイドパネル
        ├── FilterSortBuilder.tsx # リンクドDB用フィルタ・ソート条件ビルダー
        ├── MainDB.tsx        # DB原本（曲DB / 歌手DB タブ切替・新規行追加）
        ├── DataTable.tsx     # 曲DB / 歌手DB 共通テーブル描画・ダブルクリック編集
        ├── SortableItem.tsx  # @dnd-kit ソート可能ラッパーコンポーネント
        └── Settings.tsx      # YouTube APIキー入力・JSONエクスポート／インポート
```

### 詳細ドキュメント参照先
- **現行仕様の正本**：`docs/SPEC.md`
- **設計判断・Non-Goals・負債バックログ**：`docs/DECISIONS.md`
- **動作確認・スモークテスト手順**：`docs/VERIFY.md`

### 絶対禁止事項
1. **シークレット・個人パスのハードコード厳禁**：YouTube Data API キー等の認証情報や、ローカルPC固有の絶対パス（ユーザー名を含むパス等）をソースコード・設定ファイル・ドキュメントに直書きしないこと。
2. **公開クリーン原則の維持**：リポジトリ内に `.agents/` フォルダやローカル専用フック設定を作成しないこと。
3. **Non-Goals の勝手な実装禁止**：`docs/DECISIONS.md` に記載された「意図的に実装しない機能（Non-Goals）」をユーザー承認なしに追加しないこと。
4. **無断での破壊的変更・一括掃除の禁止**：機能改修と大規模リファクタリング（ファイル分割・不要資産削除）を同一変更に混ぜないこと。ユーザー可視の仕様変更時は `README.md` / `README.ja.md` / `README.zh-CN.md` と `docs/SPEC.md` を必ず同期すること。

---

## 2. Coding & UI Conventions（現行多数派パターンの凍結規約）

### 命名・エクスポート規則
- **コンポーネント**：`src/components/PascalCase.tsx` に配置し、`const ComponentName: React.FC<Props> = ...` + `export default ComponentName` を標準とする。
  - *現行の外れ値メモ*：`SortableItem.tsx` のみ名前付きエクスポート（`export const SortableItem`）。`Settings.tsx` は内部コンポーネント名が `AppSettings`。
- **ストア**：`src/store/camelCaseStore.ts` に配置し、`useXxxStore` を名前付きエクスポートする。`localStorage` 永続化キーは `youtube-song-manager-<domain>` 形式とする。
- **ユーティリティ・型定義**：純粋関数は `src/utils/camelCase.ts`、共通ドメイン型は `src/types/index.ts` に集約する。`verbatimModuleSyntax: true` が有効なため、型のインポートには必ず `import type` を使用する。
  - *現行の外れ値メモ*：`AppRoute` 型のみ `src/store/appStore.ts` 内で定義・エクスポートされている。

### 状態管理の正本
- **永続データの正本**：Zustand + `persist` ミドルウェアの3ストア（`useAppStore`, `useDataStore`, `useViewStore`）を唯一の状態正本とする。
- **算出データの非永続化**：`回/日`・`上位70%`・`流行関数`・リレーション解決結果などの派生値はストアに保存せず、`src/utils/dataStoreUtils.ts` の `hydrateSong` / `hydrateSinger` で描画・フィルタ時に動的計算する。
- **現行の特記事項（変更時注意）**：
  - `Settings.tsx` のJSONエクスポート／インポートは `localStorage` の `youtube-song-manager-data` と `youtube-song-manager-views` のみを直接読み書きし、`window.location.reload()` でストアへ反映する（APIキーを含む `youtube-song-manager-app` は意図的にエクスポート対象外）。
  - `Song.id` は手動追加時は単一UUID、YouTube検索からの登録・統合時は動画ID（複数統合時はカンマ区切り `id1,id2`）が入るため、`dataStore.ts` では `s.id === id || s.id.includes(id)` で照合している。

### UIトーン・スタイリング基準
- **配色・テーマ**：日本語UI・ダークモード専用設計。色・角丸・影・トランジションはハードコードせず、`src/index.css` の `:root` CSS変数（`--bg-base`, `--bg-surface`, `--bg-surface-hover`, `--text-primary`, `--text-secondary`, `--text-muted`, `--primary-color`, `--danger-color`, `--border-color` 等）を参照する。
- **スタイル記述方式**：ページ骨格（`.app-container`, `.sidebar`, `.main-content`, `.content-header`, `.content-body`）とボタン（`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-sm`）は `src/App.css` のクラスを使用し、コンポーネント固有の細部レイアウトは CSS変数を用いたインライン `style={{ ... }}` で記述する現行パターンを踏襲する。
- **ユーザー通知・確認**：エラー通知・削除確認・リネーム入力はブラウザ標準ダイアログ（`alert`, `window.confirm`, `window.prompt`）を使用している。

### ファイル分割の閾値
- **目安**：1ファイル **300行以内** を維持目標とする（現在すべてのソースファイルが300行以内に収まっている）。
- **追加時の原則**：機能追加によってコンポーネントが300行に近づいた場合は、UIサブコンポーネント（`src/components/`）または純粋ロジック・API処理（`src/utils/`）へ責務分離すること。
