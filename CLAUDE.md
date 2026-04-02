# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

kintone 案件管理アプリの操作マニュアル作成プロジェクト。  
`screenshot.js` で kintone の画面を自動撮影し、撮影した画像を使って Markdown マニュアルを手動で編集・管理する。

## スクリーンショット撮影

```bash
node screenshot.js
```

**事前条件**: Chrome をリモートデバッグモードで起動しておく必要がある（`--remote-debugging-port=9222`）。  
`puppeteer-core` は既存の Chrome プロセスに `http://localhost:9222` 経由で接続する（フルブラウザは同梱しない）。

撮影結果は `screenshots/` ディレクトリに PNG として保存される。

## アーキテクチャ

| ファイル | 役割 |
|----------|------|
| `screenshot.js` | Puppeteer で kintone にログインし、各ビュー・レコード詳細のスクリーンショットを撮影 |
| `kintone案件管理アプリ_マニュアル.md` | マニュアル本文（画像は `screenshots/` を相対パスで参照） |
| `kintone案件管理アプリ_マニュアル.html` | MD から変換した HTML 版 |
| `kintone案件管理アプリ_マニュアル.pdf` | HTML から変換した PDF 版 |

## 注意事項

- `screenshot.js` に認証情報がハードコードされている。Git にプッシュする前に確認すること。
- `VIEWS` 配列の順番がスクリーンショットのファイル名連番（`02_` 〜）に対応している。
- マニュアル MD 内の画像パスは `screenshots/ファイル名.png` の相対パス形式で統一する。
