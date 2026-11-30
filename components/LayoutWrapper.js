import siteMetadata from '@/data/siteMetadata'
import headerNavLinks from '@/data/headerNavLinks'
import Link from './Link'
import SectionContainer from './SectionContainer'
import Footer from './Footer'
import MobileNav from './MobileNav'
import ThemeSwitch from './ThemeSwitch'
import LocaleSwitch from './LocaleSwitch'
import { localePath, useLocale, useMessages } from '@/lib/i18n'

const LayoutWrapper = ({ children, alternates }) => {
  const locale = useLocale()
  const t = useMessages()
  return (
    <SectionContainer>
      <div className="flex flex-col justify-between h-screen">
        <header className="flex items-center justify-between py-10">
          <div>
            <Link href={localePath(locale)} aria-label={siteMetadata.headerTitle}>
              <div className="flex items-center justify-between">
                <div className="mr-3">
                  {/* A small raster file instead of the old SVG, which embedded a 2917px PNG and
                      added ~150 KB to every page's HTML and JS. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/static/images/logo-header.webp" alt="" width="60" height="43" />
                </div>
                {typeof siteMetadata.headerTitle === 'string' ? (
                  <div className="hidden h-6 text-2xl font-semibold md:block">
                    {siteMetadata.headerTitle}
                  </div>
                ) : (
                  siteMetadata.headerTitle
                )}
              </div>
            </Link>
          </div>
          <div className="flex items-center text-base leading-5">
            <div className="hidden sm:block">
              {headerNavLinks.map((link) => (
                <Link
                  key={link.key}
                  href={localePath(locale, link.href)}
                  className="p-1 font-medium text-gray-900 sm:p-4 dark:text-gray-100"
                >
                  {t.nav[link.key]}
                </Link>
              ))}
            </div>
            <LocaleSwitch alternates={alternates} className="ml-1 sm:ml-2" />
            <ThemeSwitch />
            <MobileNav />
          </div>
        </header>
        <main className="mb-auto">{children}</main>
        <Footer />
      </div>
    </SectionContainer>
  )
}

export default LayoutWrapper
