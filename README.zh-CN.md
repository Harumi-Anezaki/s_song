[English](README.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

# Song Manager

一款基于浏览器的纯前端单页 Web 应用，集成 YouTube Data API v3，支持音乐视频搜索、相似视频对比合并，并通过类似 Notion 的自定义视图（关联数据库 Linked DB）与统计汇总统一管理歌曲与歌手数据。

## 主要功能

- **YouTube 视频搜索与自动过滤**：搜索关键词若未登记会自动添加至歌手数据库，自动过滤时长不足 1 分钟或达到 8 分钟及以上的视频，并支持按最低播放量筛选结果。
- **相似视频自动评分与合并**：综合标题规范化、2-gram 相似度、时长差异、频道名称一致性及版本识别（Live / Cover / Remix 等）计算 0〜100 分相似度，可通过对比弹窗将多个视频合并为播放量累加、保留多条 URL 的曲目记录。
- **歌曲库与歌手库关联管理**：支持主唱与副唱歌手关联，以及地区、流派、用途、评价标签管理，双击表格单元格即可快速进行行内编辑。
- **统计汇总与流行度判定**：基于发布日期动态计算日均播放量（`回/日`）以及同一歌手旗下作品播放量与日均播放量的前 70% 基准值，自动标记低于双基准的曲目（`時代遅れ` / 过时）。
- **关联数据库（自定义视图）与 JSON 备份**：支持创建多个可拖拽排序的视图标签页，提供列显示开关与拖拽排序、多条件过滤（`AND` / `OR`）、多级排序与视图内搜索，并支持全量数据 JSON 导入与导出。

## 运行环境与前提条件

- **Node.js**：推荐 v20 及以上版本（含 `npm`）
- **Web 浏览器**：支持 `localStorage` 的现代浏览器（Chrome / Edge / Firefox / Safari 等）
- **YouTube Data API v3 密钥**：使用 YouTube 搜索功能时必需（在 Google Cloud Console 获取；仅浏览或手动编辑本地数据库时无需密钥即可运行）。

## 安装与启动方法

安装依赖包并启动本地开发服务器：

```bash
npm install
npm run dev
```

执行生产构建、本地预览构建产物或运行静态代码检查（Oxlint）：

```bash
npm run build
npm run preview
npm run lint
```

## 配置项与数据管理

- **配置 YouTube API 密钥**：启动应用后，打开左侧边栏的“设置（`設定`）”页面，输入您的 YouTube Data API v3 密钥（`<YOUR_YOUTUBE_API_KEY>`）。密钥仅保存在当前浏览器的 `localStorage`（`youtube-song-manager-app`）中，绝不会发送至除 YouTube 官方 API 以外的任何外部服务器。
- **本地数据存储位置**：歌曲库、歌手库与排除视频列表（`youtube-song-manager-data`）以及关联数据库的视图配置（`youtube-song-manager-views`）均自动保存在浏览器的 `localStorage` 中。
- **JSON 导出与导入**：可在“设置”页面将全部数据库内容与视图配置导出为 `song-manager-export-YYYY-MM-DD.json` 进行备份或恢复（出于安全保护，导出的 JSON 文件不会包含 YouTube API 密钥）。

## 注意事项、限制与开发说明

- 清除浏览器站点数据（`localStorage`）会导致已保存的数据丢失，请定期通过“设置”页面导出 JSON 文件进行备份。
- YouTube Data API v3 受 Google Cloud 每日配额限制（默认每天 10,000 units），每次搜索大约消耗 101 units（`search.list`: 100 + `videos.list`: 1）。
- 歌手维度的前 70% 统计指标及“流行函数（`時代遅れ`）”判定仅在该歌手关联曲目达到 6 首及以上时才会计算（5 首及以下时显示为空）。
- **开发者说明（扩展 Oxlint 类型感知规则）**：如需在生产开发中启用类型感知检查（Type-Aware Lint），可安装 `oxlint-tsgolint` 并按如下方式扩展 `.oxlintrc.json`（详情请参阅 [Oxlint 规则文档](https://oxc.rs/docs/guide/usage/linter/rules)）：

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
