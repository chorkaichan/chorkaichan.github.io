import { localeFeed } from '../lib/feeds'
import { DEFAULT_LOCALE } from '@/lib/i18n'

export const GET = () => localeFeed(DEFAULT_LOCALE, 'feed.xml')
