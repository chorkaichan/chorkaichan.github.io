import { globby } from 'globby'
import prettier from 'prettier'
import siteMetadata from '../data/siteMetadata.js'

// Sitemap of a static build in `dir` (out/ for Next.js, dist/ for Astro). It lists every page
// under <dir>/<locale>/. The root and the pre-bilingual URLs only redirect to a locale, so they are
// left out.
export async function buildSitemap(dir) {
  const prettierConfig = await prettier.resolveConfig('./prettier.config.js')
  const pages = await globby([`${dir}/ja/**/index.html`, `${dir}/en/**/index.html`])

  const routes = pages.map((page) => page.slice(dir.length).replace(/index\.html$/, '')).sort()

  const sitemap = `
        <?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
            ${routes
              .map(
                (route) => `
                        <url>
                            <loc>${siteMetadata.siteUrl}${route}</loc>
                        </url>
                    `
              )
              .join('')}
        </urlset>
    `

  return prettier.format(sitemap, { ...prettierConfig, parser: 'html' })
}
