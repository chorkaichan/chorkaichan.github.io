import '@/css/tailwind.css'
import '@/css/prism.css'

import { Inter } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import Head from 'next/head'

import Analytics from '@/components/analytics'
import LayoutWrapper from '@/components/LayoutWrapper'
import { LocaleContext } from '@/lib/i18n'

// Self-hosted at build time, so the first paint does not wait on a stylesheet from Google Fonts.
const inter = Inter({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap' })

export default function App({ Component, pageProps }) {
  // Pages under pages/[locale]/ pass their locale. Redirect pages and 404 have none and lay
  // themselves out.
  const { locale, alternates } = pageProps
  return (
    <ThemeProvider attribute="class">
      <style jsx global>{`
        :root {
          --font-inter: ${inter.style.fontFamily};
        }
      `}</style>
      <Head>
        <meta content="width=device-width, initial-scale=1" name="viewport" />
      </Head>
      <Analytics />
      {locale ? (
        <LocaleContext.Provider value={locale}>
          <LayoutWrapper alternates={alternates}>
            <Component {...pageProps} />
          </LayoutWrapper>
        </LocaleContext.Provider>
      ) : (
        <Component {...pageProps} />
      )}
    </ThemeProvider>
  )
}
