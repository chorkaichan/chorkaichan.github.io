import { useEffect } from 'react'
import Head from 'next/head'
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_META,
  LocaleContext,
  detectLocale,
  localePath,
  shareLocale,
} from '@/lib/i18n'

// Sends a visitor from a path without a locale (`/`, or a URL from before the site was bilingual)
// to the same page in their language. GitHub Pages cannot redirect on the server, so this runs in
// the browser; without JavaScript the meta refresh falls back to the Japanese page.
//
// SNS crawlers follow neither, so `children` renders the SEO tags of the page in English when the
// page has an English version. A link to `/` then shows the same card as a link to `/en/`.
export default function LocaleRedirect({ path = '/', available = LOCALES, children }) {
  // A page that exists in only one language (e.g. an untranslated post) opens in that language.
  const fallback = available.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : available[0]
  const targetFor = (locale) => localePath(available.includes(locale) ? locale : fallback, path)

  useEffect(() => {
    const target = targetFor(detectLocale())
    window.location.replace(target + window.location.search + window.location.hash)
  })

  return (
    <LocaleContext.Provider value={shareLocale(available)}>
      {children}
      {/* Rendered after `children`, so next/head keeps this robots tag instead of the page's. */}
      <Head>
        <meta name="robots" content="noindex" />
        <noscript>
          <meta httpEquiv="refresh" content={`0; url=${targetFor(fallback)}`} />
        </noscript>
      </Head>
      {/* Shown until the redirect lands, instead of a flash of the language links. */}
      <div
        role="status"
        className="locale-redirect-loader fixed inset-0 flex items-center justify-center"
      >
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-primary-500 dark:border-gray-700 dark:border-t-primary-400" />
        <span className="sr-only">Loading…</span>
      </div>
      {/* Without JavaScript the meta refresh redirects; the links stay as a manual way out. */}
      <noscript>
        <style>{'.locale-redirect-loader{display:none}'}</style>
        <div className="flex justify-center mt-24 space-x-6 text-lg">
          {available.map((locale) => (
            <a
              key={locale}
              href={targetFor(locale)}
              hrefLang={LOCALE_META[locale].htmlLang}
              className="text-primary-500 hover:text-primary-600 dark:hover:text-primary-400"
            >
              {LOCALE_META[locale].label}
            </a>
          ))}
        </div>
      </noscript>
    </LocaleContext.Provider>
  )
}
