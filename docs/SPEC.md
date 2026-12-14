# SPEC.md — Song Manager 実装仕様書（事実ベース）

本書は現行ソースコードに実装されている機能・データ構造・計算ロジックを事実ベースで記録した仕様正本です。

---

## 1. アプリケーション概要と画面構成

ブラウザの `localStorage` にデータを永続化するシングルページアプリケーション（SPA）です。左サイドバー（`Song Manager`）から以下の4画面を切り替えます（初期表示：`YouTube検索`）。

| ルートID (`AppRoute`) | メニュー表示名 | 対応コンポーネント | 主な役割 |
| :--- | :--- | :--- | :--- |
| `search` | YouTube検索 | `src/components/YouTubeSearch.tsx` | YouTube動画検索、類似動画グルーピング、曲DBへの登録・複数動画統合・除外 |
| `linked-db` | リンクドDB | `src/components/LinkedDB.tsx` | 曲DB／歌手DBを参照するカスタムビュー（表示列・フィルタ・ソート・検索）の管理と閲覧・編集 |
| `main-db` | DB原本 | `src/components/MainDB.tsx` | 曲DB・歌手DBの全カラム一覧表示、新規行追加、セル編集、削除、歌手からの検索連携 |
| `settings` | 設定 | `src/components/Settings.tsx` | YouTube Data API v3 キーの保存、DB・ビュー設定のJSONエクスポート／インポート |

---

## 2. データモデルと算出プロパティ

### 2.1 曲DB (`Song`)
永続化キー：`youtube-song-manager-data`（`songs` 配列）

| プロパティ | 表示ラベル | 型 / 選択肢 | 編集可否（テーブル上） | 仕様・備考 |
| :--- | :--- | :--- | :--- | :--- |
| `id` | ID | `string` | 不可 | 手動追加時はUUID v4。YouTube登録・統合時は動画ID（複数統合時はカンマ区切り） |
| `title` | 曲名 | `string` | 可 | ダブルクリックでテキスト編集。YouTube登録・統合直後は空文字 `""` |
| `mainSingerId` | メイン歌手 | `string` | 不可 | `Singer.id` への参照（表示時は歌手名に解決） |
| `subSingerIds` | サブ歌手 | `string[]` | 可 | カンマ区切り入力で編集（表示時は歌手名またはIDに解決） |
| `location` | 場所 | `'日本' \| '海外' \| ''` | 可 | セレクト選択 |
| `genre` | ジャンル | `'沖縄' \| 'HIPHOP' \| 'アイドル' \| ''` | 可 | セレクト選択 |
| `use` | 用途 | `'盛上' \| '高音練習' \| 'おはこ' \| ''` | 可 | セレクト選択 |
| `eval1` | 評価1 | `'排除' \| ''` | 可 | セレクト選択 |
| `urls` | URL | `string[]` | 不可 | 動画URL配列。曲名（未設定時はURL）の先頭10文字＋`...` の外部リンクとして表示 |
| `releaseDate` | リリース日 | `string` | 可 | `YYYY-MM-DD` 形式。複数動画統合時は最も古い公開日を採用 |
| `views` | 再生数 | `number` | 不可 | 複数動画統合時は選択動画の再生数合計 |
| `createdAt` | 作成日時 | `string` | 不可 | ISO 8601 日時文字列（ローカル日時形式で表示） |
| `updatedAt` | 更新日時 | `string` | 不可 | 更新時に自動更新される ISO 8601 日時文字列 |

**曲DBの算出プロパティ（`hydrateSong` で描画時に動的計算）**：
- `calcViewsPerDay`（**回/日**）：`views / max(1, (現在時刻 - releaseDate)の日数)`。`releaseDate` 未設定時は `0`。
- `calcTop70Views`（**同アーティストの再生数の上位70%**）：メイン歌手の関連曲（メイン曲＋サブ曲）が **6曲以上** ある場合のみ算出（5曲以下は空欄 `null`）。再生数降順リストの `floor(曲数 * 0.7) - 1` 番目の値。
- `calcTop70ViewsPerDay`（**同アーティストの回/日の上位70%**）：上記と同様にメイン歌手の関連曲が **6曲以上** ある場合のみ、回/日降順リストの上位70%位置の値を算出。
- `calcSingerLiking`（**歌手の好き度**）：メイン歌手の `liking` を参照。
- `calcTrend`（**流行関数**）：`calcTop70Views` と `calcTop70ViewsPerDay` が算出されており、対象曲の `views < calcTop70Views` **かつ** `calcViewsPerDay < calcTop70ViewsPerDay` の場合に `'時代遅れ'`、それ以外は `''`。

### 2.2 歌手DB (`Singer`)
永続化キー：`youtube-song-manager-data`（`singers` 配列）

| プロパティ | 表示ラベル | 型 | 編集可否（テーブル上） | 仕様・備考 |
| :--- | :--- | :--- | :--- | :--- |
| （操作列） | 操作 | ボタン | — | 「更新」ボタン押下で検索キーワードに `name` をセットし `YouTube検索` 画面へ遷移 |
| `id` | — | `string` | 不可 | UUID v4 |
| `name` | 歌手名 | `string` | 可 | YouTube検索実行時に未登録キーワードなら自動追加される |
| `liking` | 好き度 | `number \| ''` | 可 | 数値入力 |
| `singability` | 歌いやすさ | `number \| ''` | 可 | 数値入力 |
| `createdAt` | 作成日時 | `string` | 不可 | ISO 8601 日時文字列 |
| `updatedAt` | 更新日時 | `string` | 不可 | ISO 8601 日時文字列 |

**歌手DBの算出プロパティ（`hydrateSinger` で描画時に動的計算）**：
- `calcMainSongs`（**メイン曲**）：`mainSingerId === singer.id` の曲タイトル一覧（閲覧のみ）。
- `calcSubSongs`（**サブ曲**）：`subSingerIds` に `singer.id` を含む曲タイトル一覧（テーブル定義上 `editable: true`）。
- `calcSongViews`（**曲の再生数**）：関連曲（メイン＋サブ）の再生数配列。
- `calcSongViewsPerDay`（**曲の回/日**）：関連曲（メイン＋サブ）の回/日配列。
- `calcTop70Views`（**再生数_上位70%**）：関連曲6曲以上で算出。
- `calcTop70ViewsPerDay`（**回/日_上位70%**）：関連曲6曲以上で算出。

---

## 3. 画面別機能仕様

### 3.1 YouTube検索 (`YouTubeSearch.tsx` / `SimilarityCompareModal.tsx` / `youtubeSearchUtils.ts` / `youtube.ts`)
1. **検索実行フロー**：
   - APIキー未設定時はアラートを表示して中断。
   - 検索キーワードと同名の歌手が `singers` に存在しない場合、歌手DBへ新規自動登録。
   - YouTube Data API v3 の `search` エンドポイント（`part=snippet`, `maxResults=50`, `type=video`）および `videos` エンドポイント（`part=contentDetails,statistics`）を呼び出す。
2. **自動フィルタリング**：
   - **動画時間フィルタ**：**1分未満（`< 60秒`）または8分以上（`>= 480秒`）** の動画を検索結果および類似比較対象から除外。
   - **最低再生回数フィルタ**：
     - `制限なし`（`0`）：全件通過
     - `最低再生回数: 1000万回`（値 `10000000`）：実判定は `views >= 8,000,000`（800万回以上）を通過
     - `最低再生回数: 1億回`（値 `100000000`）：実判定は `views >= 80,000,000`（8000万回以上）を通過
3. **類似度スコア計算（0〜100点）とグルーピング**：
   - タイトル正規化（小文字化、全角英数→半角、括弧・記号除去、検索キーワード除去、`official` / `mv` / `pv` / `lyrics` / `歌詞付き` 等の定型語除去）を実施。
   - 新規検索結果同士および既存曲DB内の動画と総当たり比較し、以下の合計点（下限0点・四捨五入）を算出：
     - 正規化タイトルの 2-gram Jaccard 類似度 × 60点（`> 0.8` で理由「タイトルが非常に似ている」付与）
     - 両動画タイトルに検索キーワードが含まれる場合 `+15点`
     - 動画時間差が5秒以内で `+15点`、15秒以内で `+10点`（60秒以上差がある場合は警告フラグ `isWarning = true`）
     - チャンネル名一致で `+10点`
     - 別バージョン判定（`Live` / `Cover・歌ってみた` / `Remix・sped up・nightcore` / `Acoustic` / `Instrumental・karaoke・カラオケ`）の不一致1種につき `-15点`（最大 `-30点`、`Live` / `Cover` / `Remix` 不一致は `isWarning = true`）
   - スコア **70点以上** のペアを同一グループ（`g1`, `g2`, ...）に束ね、`g1`〜`g3` は行背景色（黄・紫・ピンク系）で視覚化する。表示ラベルは85点以上で `可能性高`、70〜84点で `可能性あり`。
   - 既に曲DBへ登録済みの動画IDは淡い水色背景、現在の検索キーワードで除外済みの動画IDはグレーアウト表示となる。
4. **行操作と類似候補の比較・統合モーダル**：
   - 各行の「操作」ボタンからポップオーバーを開き、「登録・更新」（単一動画を新規曲データとして曲DBへ追加）または「除外」（検索キーワード別の除外リスト `excludedVideoIds[keyword]` へ記録）を実行可能。
   - 「類似」列クリックで比較モーダルを開き、2件以上チェックして「選択した動画を統合」を実行可能。Cover / Remix / 統合済を含む場合、スコア85点未満を含む場合、Liveと通常版が混在する場合、または最大時間差が60秒以上ある場合は確認ダイアログ（`window.confirm`）を表示した上で、再生数合算・最古公開日・複数URL・カンマ区切りIDを持つ新規曲レコードとして登録する。

### 3.2 リンクドDB (`LinkedDB.tsx` / `LinkedDBSettingsPanel.tsx` / `FilterSortBuilder.tsx` / `dataStoreUtils.ts`)
- **初回セットアップ**：ビューが0件の場合、参照元DB（`曲DBを参照` または `歌手DBを参照`）を選択して初期ビューを作成する。
- **マルチビュータブ管理**：
  - タブクリックで切替（最後に開いたビューIDを `lastOpenedViewId` に記憶）。
  - `@dnd-kit` によるタブのドラッグ＆ドロップ並び替え。
  - アクティブタブのアイコンまたはダブルクリックで名称変更、コピー追加（`(コピー)`）、削除（残り1件時は削除不可）。
- **表示カスタマイズと絞り込み**：
  - **ビュー内検索**：曲ビューは `title`、歌手ビューは `name` に対する部分一致フィルタ（永続化しない一時検索）。
  - **折り返し表示切替**：セル内テキストの `nowrap` / 折り返し表示をビューごとに切替・保存。
  - **表示設定サイドパネル**：
    - 表示カラムのON/OFFチェックおよびドラッグ＆ドロップによる列順変更（初期ビューに含まれるカラム集合を対象）。
    - **フィルター**：対象カラム（曲：曲名/メイン歌手/ジャンル/用途/再生数/回/日、歌手：歌手名/好き度/歌いやすさ/再生数_上位70%）に対し、`含む (contains)` / `一致 (equals)` / `> (greaterThan)` / `< (lessThan)` 条件を複数追加可能（2条件以上で `AND` / `OR` 切替可）。
    - **並び替え**：上記対象カラムに対し `昇順 (asc)` / `降順 (desc)` を複数段設定可能。

### 3.3 DB原本 (`MainDB.tsx` / `DataTable.tsx`)
- `曲DB` / `歌手DB` のタブ切替と「新規追加」ボタンによる空レコード追加。
- `editable: true` カラムのダブルクリックによるインライン編集（`Enter` またはフォーカスアウトで保存）と、行右端のゴミ箱ボタンによる確認付き削除（このテーブル編集・削除機能はリンクドDB上のテーブル表示でも共通利用される）。

### 3.4 設定・データ管理 (`Settings.tsx`)
- **YouTube API キー設定**：テキスト入力時に即時 `useAppStore`（`localStorage` の `youtube-song-manager-app`）へ保存される。
- **JSONエクスポート**：`youtube-song-manager-data` と `youtube-song-manager-views` を束ね、`song-manager-export-YYYY-MM-DD.json` としてダウンロードする（APIキーは出力されない）。
- **JSONインポート**：`.json` ファイルを読み込み、上記2つの `localStorage` キーを上書きしてページをリロードする。
