import { getCollection, getEntry } from 'astro:content'
import { isPublished } from '@/lib/publish'
import { DEFAULT_LOCALE, LOCALES, localePath } from '@/lib/i18n'
import kebabCase from '@/lib/utils/kebabCase'

// Published posts of a locale, newest first. Drafts and posts whose date has not come are left out,
// as in lib/content.js.
export async function getPosts(locale) {
  const now = new Date()
  const entries = await getCollection(
    'blog',
    ({ id, data }) => id.startsWith(`${locale}/`) && isPublished(data, now)
  )
  return (
    entries
      .map((entry) => ({ ...entry, slug: entry.id.slice(locale.length + 1) }))
      // Same order as lib/mdx.js: newest first, then by file name.
      .sort((a, b) => a.id.localeCompare(b.id))
      .sort((a, b) => new Date(b.data.date) - new Date(a.data.date))
  )
}

// Tag slug => number of published posts, counted in file name order like lib/tags.js so that
// tags with the same count keep the same order on the tags page.
export async function getTags(locale) {
  const posts = (await getPosts(locale)).sort((a, b) => a.id.localeCompare(b.id))
  const counts = {}
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const slug = kebabCase(tag)
      counts[slug] = (counts[slug] || 0) + 1
    }
  }
  return counts
}

export const postsWithTag = (posts, tag) =>
  posts.filter((post) => post.data.tags.some((t) => kebabCase(t) === tag))

// Falls back to the Japanese profile when an author has no translation yet, as lib/content.js does.
export const getAuthorEntry = async (locale, name) =>
  (await getEntry('authors', `${locale}/${name}`)) ??
  (await getEntry('authors', `${DEFAULT_LOCALE}/${name}`))

export const getAuthor = async (locale, name) => (await getAuthorEntry(locale, name)).data

// Published posts in the shape lib/generate-rss.js reads: the front matter plus `slug`.
export const feedPosts = (posts) => posts.map((post) => ({ ...post.data, slug: post.slug }))

// Paths of the same post in every locale. A locale without a translation points to its blog index.
export async function postAlternates(slug) {
  const entries = await Promise.all(
    LOCALES.map(async (locale) => {
      const exists = (await getPosts(locale)).some((post) => post.slug === slug)
      return [
        locale,
        exists
          ? { href: localePath(locale, `/blog/${slug}`), exists }
          : { href: localePath(locale, '/blog'), exists },
      ]
    })
  )
  return Object.fromEntries(entries)
}

// Paths of the same tag page in every locale. Tags are translated, so most point to the tag index.
export async function tagAlternates(tag) {
  const entries = await Promise.all(
    LOCALES.map(async (locale) => {
      const exists = tag in (await getTags(locale))
      return [
        locale,
        exists
          ? { href: localePath(locale, `/tags/${tag}`), exists }
          : { href: localePath(locale, '/tags'), exists },
      ]
    })
  )
  return Object.fromEntries(entries)
}
