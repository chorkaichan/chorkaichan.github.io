import { localeFeed } from '../../lib/feeds'
import { LOCALES } from '@/lib/i18n'

export const getStaticPaths = () => LOCALES.map((locale) => ({ params: { locale } }))

export const GET = ({ params: { locale } }) => localeFeed(locale, `${locale}/feed.xml`)
