// @ts-check
import { defineConfig } from 'astro/config';
import remarkBook from './src/plugins/remark-book.mjs';

const base = '/';

// https://astro.build/config
export default defineConfig({
  // 組織の Pages サイト（shoka-org.github.io）なのでルート公開。base は付けない。
  // 将来プロジェクト Pages に移す場合は base を設定する。サイト内リンクはすべて
  // import.meta.env.BASE_URL 経由で組み立てているので、base の追加だけで追従できる。
  site: 'https://shoka-org.github.io',
  base,
  trailingSlash: 'ignore',
  markdown: {
    // remarkBook: H1 抽出＋相対リンク／画像パスの書き換え
    remarkPlugins: [[remarkBook, { base }]],
  },
});
