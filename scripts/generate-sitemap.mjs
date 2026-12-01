import fs from 'fs'
import { buildSitemap } from './sitemap.mjs'

// Writes the sitemap of the Next.js static export.
;(async () => {
  const formatted = await buildSitemap('out')

  fs.writeFileSync('public/sitemap.xml', formatted)
  // `next build` has already copied public/ into out/, so write the static export copy too.
  if (fs.existsSync('out')) {
    fs.writeFileSync('out/sitemap.xml', formatted)
  }
})()
