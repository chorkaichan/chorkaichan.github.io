import { getCollection } from 'astro:content'
import { isPublished } from '@/lib/publish'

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
