import path from 'node:path';

// 教科書リポジトリの GitHub オーガニゼーション（books.json の repo 省略時）。
const ORG = 'shoka-org';
const BRANCH = 'main';

/**
 * frontmatter を使わない教科書本文向けの remark プラグイン。
 *  1. 本文先頭の H1 を取り出して本文から除去する（タイトルはレイアウト側で表示する）
 *  2. 相対リンクを書き換える
 *     - 同じ言語ディレクトリ内の章（例: ./01-introduction.md）→ サイト内の章ページ
 *     - それ以外（docs/、README.md など）→ 教科書リポジトリの GitHub ページ
 *  3. 相対パスの画像（例: ../../figs/x.svg）→ 教科書リポジトリの raw URL
 *
 * @param {{ base?: string }} [options] base: astro.config の base（サイト内リンクの接頭辞）
 */
export default function remarkBook(options = {}) {
  const base = (options.base ?? '/').replace(/\/?$/, '/');
  return (tree, file) => {
    extractTitle(tree, file);
    rewriteRelativeUrls(tree, file, base);
  };
}

function extractTitle(tree, file) {
  const children = tree.children ?? [];
  const i = children.findIndex((node) => node.type === 'heading' && node.depth === 1);
  if (i === -1) return;
  const title = mdastToString(children[i]).trim();
  children.splice(i, 1);
  file.data.astro ??= {};
  file.data.astro.frontmatter ??= {};
  file.data.astro.frontmatter.title = title;
}

function rewriteRelativeUrls(tree, file, base) {
  const filePath = (file.path ?? file.history?.[0] ?? '').replace(/\\/g, '/');
  // src/content/books/<book>/contents/<lang>/<file>.md
  const m = filePath.match(/\/books\/([^/]+)\/(contents\/[^/]+)\/[^/]+\.md$/);
  if (!m) return;
  const [, book, dirInRepo] = m;
  const repo = `${ORG}/${book}`;

  visit(tree, (node) => {
    if ((node.type !== 'link' && node.type !== 'image') || !isRelative(node.url)) return;
    const [rawPath, hash] = splitHash(node.url);
    if (rawPath === '') return;
    const resolved = path.posix.normalize(path.posix.join(dirInRepo, rawPath)).replace(/\/$/, '');

    if (node.type === 'image') {
      node.url = `https://raw.githubusercontent.com/${repo}/${BRANCH}/${resolved}`;
      return;
    }

    const chapter = path.posix.dirname(resolved) === dirInRepo && resolved.endsWith('.md');
    if (chapter) {
      node.url = `${base}${book}/${path.posix.basename(resolved, '.md')}/${hash}`;
    } else {
      const kind = rawPath.endsWith('/') ? 'tree' : 'blob';
      node.url = `https://github.com/${repo}/${kind}/${BRANCH}/${resolved}${hash}`;
      node.data ??= {};
      node.data.hProperties = { ...(node.data.hProperties ?? {}), rel: 'noopener noreferrer' };
    }
  });
}

// --- helpers ---------------------------------------------------------------

function mdastToString(node) {
  if (typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) return node.children.map(mdastToString).join('');
  return '';
}

function visit(node, fn) {
  fn(node);
  if (Array.isArray(node.children)) for (const child of node.children) visit(child, fn);
}

function isRelative(url) {
  return (
    !!url &&
    !/^[a-z][a-z0-9+.-]*:/i.test(url) && // http:, mailto: など
    !url.startsWith('//') &&
    !url.startsWith('/') &&
    !url.startsWith('#')
  );
}

function splitHash(url) {
  const i = url.indexOf('#');
  return i === -1 ? [url, ''] : [url.slice(0, i), url.slice(i)];
}
