#!/usr/bin/env node
// books.json に並んだ教科書リポジトリを src/content/books/<id> に取り込む。
//
//   - 既定: GitHub の <repo>（省略時は shoka-org/<id>）を shallow clone する。
//   - SHOKA_BOOKS_DIR=<dir> を指定すると、<dir>/<id> のローカル作業コピーを
//     そのままコピーする（リモート作成前の確認や、執筆中の手元プレビュー用）。
//   - 取得に失敗した教科書はスキップする（サイトは「本文準備中」として表示され、
//     ビルド自体は止めない）。
//
// GitHub Actions では CONTENT_TOKEN（非公開リポジトリ用の PAT、または github.token）
// を使って clone する。
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'src/content/books');
const books = JSON.parse(readFileSync(path.join(root, 'books.json'), 'utf8'));
const localDir = process.env.SHOKA_BOOKS_DIR
  ? path.resolve(root, process.env.SHOKA_BOOKS_DIR)
  : undefined;
const token = process.env.CONTENT_TOKEN;

mkdirSync(outDir, { recursive: true });

let failed = 0;
for (const book of books) {
  const repo = book.repo ?? `shoka-org/${book.id}`;
  const branch = book.branch ?? 'main';
  const dest = path.join(outDir, book.id);
  rmSync(dest, { recursive: true, force: true });

  try {
    if (localDir) {
      const src = path.join(localDir, book.id);
      if (!existsSync(src)) throw new Error(`local copy not found: ${src}`);
      cpSync(src, dest, {
        recursive: true,
        filter: (p) =>
          !path
            .relative(src, p)
            .split(path.sep)
            .some((part) => part === '.git' || part === 'node_modules'),
      });
      console.log(`✓ ${book.id}: copied from ${src}`);
    } else {
      const auth = token ? `x-access-token:${token}@` : '';
      execFileSync(
        'git',
        ['clone', '--depth', '1', '--branch', branch, `https://${auth}github.com/${repo}.git`, dest],
        { stdio: ['ignore', 'ignore', 'inherit'] },
      );
      // 教科書リポジトリの git 履歴は成果物に不要
      rmSync(path.join(dest, '.git'), { recursive: true, force: true });
      console.log(`✓ ${book.id}: cloned ${repo}@${branch}`);
    }
  } catch (error) {
    failed++;
    rmSync(dest, { recursive: true, force: true });
    console.warn(`! ${book.id}: skipped (${error instanceof Error ? error.message : error})`);
  }
}

if (failed > 0) {
  console.warn(`${failed} book(s) could not be fetched; their pages will show a placeholder.`);
}
