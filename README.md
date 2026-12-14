[English](README.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

# Song Manager

A browser-based single-page web application integrated with the YouTube Data API v3 to search music videos, compare and merge duplicate/similar uploads, and manage songs and artists with Notion-like custom views (Linked DB) and statistical rollups.

## Features

- **YouTube Video Search & Auto-Filtering**: Automatically registers new search keywords into the Singer DB, excludes videos shorter than 1 minute or 8 minutes and longer, and filters results by minimum view count thresholds.
- **Automated Similarity Scoring & Video Merging**: Scores candidate pairs from 0 to 100 using title normalization, 2-gram Jaccard similarity, duration difference, channel matching, and version detection (Live / Cover / Remix, etc.), allowing multi-video view-count aggregation and URL merging via a comparison modal.
- **Relational Song & Singer Databases**: Links main and sub singers to songs, manages location, genre, purpose, and evaluation tags, and supports quick inline editing by double-clicking table cells.
- **Statistical Rollups & Trend Detection**: Dynamically calculates daily views (`views/day`) from the release date alongside each artist's top-70% benchmarks for total views and daily views, automatically flagging underperforming tracks (`時代遅れ` / outdated).
- **Linked DB (Custom Views) & JSON Backup**: Supports multiple draggable view tabs with column visibility/order controls, multi-condition `AND` / `OR` filters, multi-level sorting, and in-view search, plus full JSON export and import.

## Requirements

- **Node.js**: v20 or later recommended (with `npm`)
- **Web Browser**: Modern browser supporting `localStorage` (Chrome, Edge, Firefox, Safari, etc.)
- **YouTube Data API v3 Key**: Required for the YouTube search feature (issued via Google Cloud Console; browsing and manually editing the local databases works without an API key).

## Installation & Usage

Install dependencies and start the local development server:

```bash
npm install
npm run dev
```

Run a production build, preview the built bundle, or run static analysis (Oxlint):

```bash
npm run build
npm run preview
npm run lint
```

## Configuration

- **Setting Your YouTube API Key**: After launching the app, open **Settings** (`設定`) from the left sidebar and enter your YouTube Data API v3 key (`<YOUR_YOUTUBE_API_KEY>`). The key is stored exclusively in your browser's `localStorage` (`youtube-song-manager-app`) and is never sent to any external server other than the official YouTube API.
- **Local Data Persistence**: All songs, singers, and excluded video lists (`youtube-song-manager-data`) as well as Linked DB view configurations (`youtube-song-manager-views`) are automatically persisted in your browser's `localStorage`.
- **JSON Export & Import**: From the **Settings** screen, you can back up and restore all database records and custom views as `song-manager-export-YYYY-MM-DD.json` (for security, your YouTube API key is excluded from exported JSON files).

## Notes, Limitations & Developer Options

- Clearing your browser's site data (`localStorage`) will erase stored records; please export a JSON backup regularly from the Settings screen.
- The YouTube Data API v3 enforces a daily Google Cloud quota (10,000 units/day by default); each search consumes approximately 101 units (`search.list`: 100 + `videos.list`: 1).
- Per-artist top-70% metrics and the trend indicator (`時代遅れ`) are calculated only when an artist has 6 or more linked songs (left blank for 5 or fewer songs).
- **Developer Note (Expanding Oxlint Type-Aware Rules)**: To enable type-aware lint rules for production development, install `oxlint-tsgolint` and expand `.oxlintrc.json` as follows (see the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for details):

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
