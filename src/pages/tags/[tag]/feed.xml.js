import { tagFeed, tagsOf } from '../../../lib/feeds'
import { DEFAULT_LOCALE } from '@/lib/i18n'

export const getStaticPaths = async () =>
  (await tagsOf(DEFAULT_LOCALE)).map((tag) => ({ params: { tag } }))

export const GET = ({ params: { tag } }) => tagFeed(DEFAULT_LOCALE, tag, `tags/${tag}/feed.xml`)
