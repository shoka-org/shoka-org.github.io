# Shoka（書架）

**Shoka** は、誰でも読めて、誰でも編集に参加できるオープンソース教科書を集める GitHub Organization [`shoka-org`](https://github.com/shoka-org) のポータルサイトです。
「オープンソース教科書を並べる書架」として、各教科書リポジトリの本文を取り込み、一冊ずつ読める形で公開します。

- 公開 URL: https://shoka-org.github.io/
- 教科書: [『Cancer』](https://github.com/shoka-org/cancer)・[『AI』](https://github.com/shoka-org/ai)・[『科学』](https://github.com/shoka-org/science)・[『量子』](https://github.com/shoka-org/quantum)・[『半導体』](https://github.com/shoka-org/semiconductor)（サイト上は `/<id>/`）
- 構成: [Astro](https://astro.build/) 5 による静的サイト、GitHub Pages（組織サイト）で公開

## ローカルでの起動

パッケージマネージャは **pnpm**、Node.js は 22 以上を想定しています。

```bash
pnpm install

# 教科書の本文を取り込む（どちらか）
pnpm fetch-books                         # GitHub の shoka-org/<id> を clone
SHOKA_BOOKS_DIR=.. pnpm fetch-books      # 隣のディレクトリ ../<id> の作業コピーをコピー

pnpm dev        # 開発サーバ（http://localhost:4321）
```

本文を取り込まなくてもサイトは起動します。その場合、教科書ページは「本文準備中」と表示されます。

## ビルド

```bash
pnpm fetch-books   # 必要に応じて
pnpm check         # 型チェック（astro check）
pnpm build         # dist/ を生成
pnpm preview       # ビルド結果をローカルで確認
```

## デプロイ

`main` への push（または Actions の手動実行）で [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) が動き、
教科書の取り込み → ビルド → GitHub Pages への公開を行います。

初回のみ、次の設定が必要です。

1. リポジトリの **Settings → Pages → Source** を「GitHub Actions」にする。
2. 非公開の教科書リポジトリを取り込む場合は、Secrets に `CONTENT_PAT`（教科書リポジトリの read 権限を持つ PAT）を登録する。

教科書リポジトリが更新されても、このサイトは自動では再ビルドされません。反映するには Actions の **Run workflow** を実行してください。

## 構成

```
books.json                     教科書の一覧（id / title / description / lang / order）
scripts/fetch-books.mjs        books.json の教科書を src/content/books/<id> に取り込む
src/
  content.config.ts            chapters コレクション（<book>/contents/<lang>/*.md）
  content/books/               ← 取り込み先（.gitignore 済み）
  layouts/Base.astro           共通レイアウトと配色（生成り・藍・朱）
  lib/books.ts                 教科書・章の一覧
  plugins/remark-book.mjs      H1 抽出、相対リンク・画像パスの書き換え
  pages/
    index.astro                トップ（書架・教科書一覧・参加方法・ライセンス）
    [book]/index.astro         教科書の目次
    [book]/[chapter].astro     章ページ
public/favicon.svg             アイコン（ファビコンとサイドバーのロゴ）
```

### 教科書を書架に追加する

`books.json` に 1 件追加します。

```json
{ "id": "cancer", "title": "Cancer", "titleJa": "がん", "description": "…", "lang": "ja", "order": 1 }
```

- 本文は `shoka-org/<id>` リポジトリの `contents/<lang>/*.md` から取り込みます（`"repo"` と `"branch"` で上書きできます）。
- 章の順序はファイル名先頭の数字（`00-preface.md`）、タイトルは本文の最初の `# 見出し` で決まります。frontmatter は使いません。
- 章どうしの相対リンク（`./01-introduction.md`）はサイト内の章ページに、そのほかの相対リンクと画像は教科書リポジトリの GitHub URL に書き換えます。
- 教科書リポジトリでは個別に GitHub Pages を有効にしないでください。`shoka-org.github.io/<id>/` のパスがこのサイトの教科書ページとぶつかります。

## ライセンス

- **サイトのコンテンツ**（このサイトのために書いた文章など）: [CC0 1.0 Universal](LICENSE)
- **サイトのソースコード**: [Mebae](https://github.com/Mebae-org/Mebae-org.github.io) のビルド・レイアウト・取り込みの仕組みを改変して再利用しています。
  再利用したコードは元の **MIT License** に従い、その著作権表示と許諾表示を [LICENSE-CODE](LICENSE-CODE) に残しています。
  CC0 は、この MIT 部分には適用されません。
- 各教科書の本文のライセンスは、それぞれのリポジトリに従います（現在の教科書はすべて CC0 1.0）。
