[English](README.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

# Song Manager

YouTube Data API v3 と連携し、類似動画の比較・統合やNotionライクなカスタムビュー（リンクドDB）・統計ロールアップで楽曲と歌手を一元管理するブラウザ完結型Webアプリです。

## 主な機能

- **YouTube動画検索＆自動フィルタリング**：キーワード検索時に未登録の歌手名を歌手DBへ自動追加し、1分未満・8分以上の動画を自動除外した上で最低再生回数フィルタを適用して一覧化します。
- **類似動画の自動スコアリング＆統合**：タイトル正規化・2-gram類似度・動画時間差・チャンネル名一致・別バージョン（Live / Cover / Remix 等）判定から0〜100点の類似度を算出し、比較モーダルから複数動画の再生数合算・複数URL統合を行えます。
- **曲DB・歌手DBのリレーション管理**：メイン歌手・サブ歌手の紐付けや、場所・ジャンル・用途・評価タグの管理に対応し、テーブルセルのダブルクリックで素早くインライン編集できます。
- **統計ロールアップ＆流行判定**：公開日からの経過日数に基づく1日あたり再生数（`回/日`）や、同一アーティスト内の再生数・回/日の上位70%基準値を動的に算出し、基準を下回る楽曲を自動判定（`時代遅れ`）します。
- **リンクドDB（カスタムビュー）＆JSONバックアップ**：表示カラムのON/OFF・ドラッグ並び替え、複数条件フィルタ（AND / OR）、複数段ソート、ビュー内検索を備えたタブ式ビューを複数作成でき、全データをJSONファイルで入出力できます。

## 動作環境・前提条件

- **Node.js**：v20 以上推奨（および `npm`）
- **Webブラウザ**：`localStorage` に対応したモダンブラウザ（Chrome / Edge / Firefox / Safari 等）
- **YouTube Data API v3 キー**：YouTube検索機能を利用する場合に必要です（Google Cloud Console で発行。DB閲覧・手動編集のみの場合はキーなしでも動作します）。

## セットアップ／起動方法

依存パッケージをインストールして開発サーバーを起動します。

```bash
npm install
npm run dev
```

本番ビルド、プレビュー確認、および静的解析（Oxlint）は以下のコマンドで実行できます。

```bash
npm run build
npm run preview
npm run lint
```

## 設定項目・データ管理

- **YouTube API キーの設定**：アプリ起動後、左サイドバーの「設定」画面を開き、ご自身の YouTube Data API v3 キー（`<YOUR_YOUTUBE_API_KEY>`）を入力してください。キーはお使いのブラウザの `localStorage`（`youtube-song-manager-app`）内にのみ保存され、YouTube公式API以外の外部サーバーへは一切送信されません。
- **データの保存先**：曲DB・歌手DB・除外動画設定（`youtube-song-manager-data`）およびリンクドDBのビュー設定（`youtube-song-manager-views`）は、すべてブラウザの `localStorage` に自動保存されます。
- **JSONエクスポート／インポート**：「設定」画面から全DBデータとビュー設定を `song-manager-export-YYYY-MM-DD.json` としてバックアップ・復元できます（セキュリティ保護のため、エクスポートされるJSONファイルにYouTube APIキーは含まれません）。

## 注意事項・制限事項・開発メモ

- ブラウザのサイトデータ（`localStorage`）を削除すると保存データが消去されるため、定期的に「設定」画面からJSONエクスポートでバックアップを取得してください。
- YouTube Data API v3 には Google Cloud 側のクォータ制限（標準で 10,000 units/日）があり、検索1回あたり約 101 units（`search.list`: 100 + `videos.list`: 1）を消費します。
- アーティスト別の上位70%指標および「流行関数（`時代遅れ`）」判定は、対象歌手に紐づく楽曲が6曲以上登録されている場合にのみ算出されます（5曲以下の場合は空欄となります）。
- **開発者向けメモ（Oxlint 型認識ルールの拡張）**：より厳密な型認識リント（Type-Aware Lint）を有効化する場合は、`oxlint-tsgolint` をインストールし、`.oxlintrc.json` を以下のように拡張できます（詳細は [Oxlint ルールドキュメント](https://oxc.rs/docs/guide/usage/linter/rules) を参照）。

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```
