// RSS feeds, written by the same generator as the Next.js build (lib/generate-rss.js), so the
// feeds stay the same: one per locale and one per tag. The Japanese feeds also live at the paths
// from before the site was bilingual (/feed.xml, /tags/<tag>/feed.xml).
import generateRss from '@/lib/generate-rss'
import { feedPosts, getPosts, getTags, postsWithTag } from './posts'

const rss = (body) =>
  new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })

export const localeFeed = async (locale, page) =>
  rss(generateRss(feedPosts(await getPosts(locale)), locale, page))

export const tagFeed = async (locale, tag, page) =>
  rss(generateRss(feedPosts(postsWithTag(await getPosts(locale), tag)), locale, page))

export const tagsOf = async (locale) => Object.keys(await getTags(locale))
