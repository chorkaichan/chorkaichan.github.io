// `yarn build` writes the static site to out/, which GitHub Pages and Vercel serve.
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
import { refractor } from 'refractor/all'
import quint from './src/lib/prism-quint.mjs'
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

// rehype-prism-plus highlights with this refractor instance, so the Quint grammar is added to it.
refractor.register(quint)

export default defineConfig({
  site: 'https://chorkaichan.github.io',
  outDir: './out',
  trailingSlash: 'always',
  integrations: [mdx(), staticFiles(), pictures()],
  // Fetches a page when the pointer rests on its link, so the next page opens at once.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // GFM is on by default in Astro. Smartypants and Shiki are turned off: quotes stay as written and
  // code is highlighted with Prism (css/prism.css).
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
      // Only upright Inter, as the site loaded it from Google Fonts before: the italic file would be
      // preloaded on every page.
      styles: ['normal'],
      subsets: ['latin'],
      display: 'swap',
    },
  ],
  experimental: {
    // Drops the <title> in the social icons. A screen reader reads the icon's name from the sr-only
    // text next to it.
    svgOptimizer: svgoOptimizer({ plugins: ['preset-default', 'removeTitle'] }),
  },
  vite: {
    resolve: {
      alias: {
        '@/data': dir('./data'),
        '@/lib': dir('./lib'),
      },
    },
  },
})
