// Astro build that runs alongside Next.js while the site moves over (see src/).
// `yarn build:astro` writes static files to dist/. The public build still comes from Next.js (out/).
import { fileURLToPath } from 'node:url'
import { defineConfig, fontProviders, svgoOptimizer } from 'astro/config'
import mdx from '@astrojs/mdx'

const dir = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  site: 'https://chorkaichan.github.io',
  outDir: './dist',
  trailingSlash: 'always',
  integrations: [mdx()],
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: ['400', '600', '700'],
      subsets: ['latin'],
      display: 'swap',
    },
  ],
  experimental: {
    // Drops the <title> in the social icons, as svgr does for the Next.js build. A screen reader
    // reads the icon's name from the sr-only text next to it.
    svgOptimizer: svgoOptimizer({ plugins: ['preset-default', 'removeTitle'] }),
  },
  vite: {
    resolve: {
      // Same aliases as jsconfig.json, so src/ can share lib/ and data/ with the Next.js pages.
      alias: {
        '@/components': dir('./components'),
        '@/data': dir('./data'),
        '@/layouts': dir('./layouts'),
        '@/lib': dir('./lib'),
        '@/css': dir('./css'),
      },
    },
  },
})
