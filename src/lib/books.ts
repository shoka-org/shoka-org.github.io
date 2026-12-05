import { getCollection, type CollectionEntry } from 'astro:content';
import books from '../../books.json';

export type ChapterEntry = CollectionEntry<'chapters'>;

export interface Book {
  id: string;
  title: string;
  titleJa?: string;
  description: string;
  lang: string;
  status?: string;
  order: number;
  repo?: string;
  branch?: string;
}

export interface Chapter {
  book: string;
  lang: string;
  /** ファイル名（拡張子なし）。URL にもそのまま使う（例: 00-preface） */
  slug: string;
  /** ファイル名先頭の数字（00-preface → 0） */
  order: number;
  title: string;
  entry: ChapterEntry;
}

export const ORG = 'shoka-org';
export const ORG_URL = `https://github.com/${ORG}`;

export function getBooks(): Book[] {
  return [...(books as Book[])].sort((a, b) => a.order - b.order);
}

export function repoOf(book: Book): string {
  return book.repo ?? `${ORG}/${book.id}`;
}

export function repoUrl(book: Book): string {
  return `https://github.com/${repoOf(book)}`;
}

/** 本文（frontmatter を除いた raw markdown）の先頭 H1 からタイトルを導出する */
export function deriveTitle(body: string | undefined): string | undefined {
  return body?.match(/^\s{0,3}#\s+(.+?)\s*$/m)?.[1];
}

/** glob loader の id（例: cancer/contents/ja/00-preface）を分解する */
function parseId(id: string) {
  const [book = '', , lang = '', slug = ''] = id.split('/');
  return { book, lang, slug, order: Number(slug.match(/^\d+/)?.[0] ?? 9999) };
}

/** 教科書の章を、その教科書の言語（books.json の lang）でファイル名順に返す */
export async function getChapters(book: Book): Promise<Chapter[]> {
  const all = await getCollection('chapters', (entry) => !entry.data.draft);
  return all
    .map((entry) => ({ ...parseId(entry.id), entry }))
    .filter((c) => c.book === book.id && c.lang === book.lang)
    .map((c) => ({ ...c, title: c.entry.data.title ?? deriveTitle(c.entry.body) ?? c.slug }))
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}
