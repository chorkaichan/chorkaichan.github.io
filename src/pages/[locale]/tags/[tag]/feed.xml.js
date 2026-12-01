import { tagFeed, tagsOf } from '../../../../lib/feeds'
import { LOCALES } from '@/lib/i18n'

export async function getStaticPaths() {
  const paths = []
  for (const locale of LOCALES) {
    for (const tag of await tagsOf(locale)) paths.push({ params: { locale, tag } })
  }
  return paths
}

export const GET = ({ params: { locale, tag } }) =>
  tagFeed(locale, tag, `${locale}/tags/${tag}/feed.xml`)
