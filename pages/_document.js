import Document, { Html, Head, Main, NextScript } from 'next/document'
import { DEFAULT_LOCALE, LOCALE_META, isLocale } from '@/lib/i18n'

class MyDocument extends Document {
  render() {
    // Pages under pages/[locale]/ carry the locale in their route params.
    const locale = this.props.__NEXT_DATA__.query?.locale
    const lang = LOCALE_META[isLocale(locale) ? locale : DEFAULT_LOCALE].htmlLang
    return (
      <Html lang={lang}>
        <Head>
          <link rel="apple-touch-icon" sizes="76x76" href="/static/favicons/apple-touch-icon.png" />
          <link
            rel="icon"
            type="image/png"
            sizes="32x32"
            href="/static/favicons/favicon-32x32.png"
          />
          <link
            rel="icon"
            type="image/png"
            sizes="16x16"
            href="/static/favicons/favicon-16x16.png"
          />
          <link rel="manifest" href="/static/favicons/site.webmanifest" />
          <link rel="mask-icon" href="/static/favicons/safari-pinned-tab.svg" color="#5bbad5" />
          <meta name="msapplication-TileColor" content="#000000" />
          <meta name="theme-color" content="#000000" />
        </Head>
        <body className="antialiased text-black bg-white dark:bg-gray-900 dark:text-white">
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}

export default MyDocument
