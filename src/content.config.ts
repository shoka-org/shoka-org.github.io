import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 単一の chapters コレクション。教科書ごとにコレクションを分けない。
// 読み込み対象: src/content/books/<book>/contents/<lang>/*.md
// （scripts/fetch-books.mjs が books.json をもとに取り込む）
// メタデータ（book / lang / order / title）は frontmatter ではなく、
// パス構造と本文の H1 から導出する（src/lib/books.ts / remark-book.mjs）。
const chapters = defineCollection({
  loader: glob({
    pattern: '*/contents/*/*.md',
    base: './src/content/books',
    // 既定の generateId は小文字化・スラッグ化するため、パスをそのまま id にする。
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z
    .object({
      title: z.string().optional(),
      draft: z.boolean().optional(),
    })
    .passthrough(),
});

export const collections = { chapters };
