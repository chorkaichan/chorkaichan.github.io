// Astro build that runs alongside Next.js while the site moves over (see src/).
// `yarn build:astro` writes static files to dist/. The public build still comes from Next.js (out/).
import { fileURLToPath } from 'node:url'
import { defineConfig, fontProviders, svgoOptimizer } from 'astro/config'
import mdx from '@astrojs/mdx'
import { unified } from '@astrojs/markdown-remark'
import remarkMath from 'remark-math'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeKatex from 'rehype-katex'
import rehypeCitation from 'rehype-citation'
import rehypePrismPlus from 'rehype-prism-plus'
import {
  rehypeExternalLinks,
  rehypeMathFlag,
  rehypePreWrapper,
  remarkCodeTitles,
  remarkImageSize,
} from './src/lib/markdown.mjs'
import staticFiles from './src/integrations/static-files.mjs'
import pictures, { rehypePicture } from './src/integrations/pictures.mjs'

const dir = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  site: 'https://chorkaichan.github.io',
  outDir: './dist',
  trailingSlash: 'always',
  integrations: [mdx(), staticFiles(), pictures()],
  // Fetches a page when the pointer rests on its link, so the next page opens at once.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Same plugins and order as lib/mdx.js. GFM is on by default in Astro. Smartypants and Shiki
  // are turned off because the Next.js build does not change quotes and highlights with Prism.
  markdown: {
    syntaxHighlight: false,
    processor: unified({
      smartypants: false,
      remarkPlugins: [remarkCodeTitles, remarkMath, remarkImageSize],
      rehypePlugins: [
        rehypeSlug,
        rehypeAutolinkHeadings,
        rehypeKatex,
        rehypeMathFlag,
        [rehypeCitation, { path: dir('./data') }],
        [rehypePrismPlus, { ignoreMissing: true }],
        rehypeExternalLinks,
        rehypePreWrapper,
        rehypePicture,
      ],
    }),
  },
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
