import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { globby } from 'globby'
import { buildSitemap } from '../../scripts/sitemap.mjs'

// Files the old Next.js build wrote into public/ (gitignored), which may still be in a checkout.
// Astro skips a route when public/ has a file at the same path, so these would hide the feeds and
// the sitemap that Astro builds.
const NEXT_GENERATED = ['feed.xml', 'sitemap.xml', '{ja,en}/**/*.xml', 'tags/**/*.xml']

// Prepares public/ and finishes dist/ around the Astro build:
// - removes the files the old Next.js build left in public/, so the Astro routes write them,
// - writes sitemap.xml from the built pages,
// - copies 404.html to 404/index.html, so both URLs keep working as before the move to Astro.
export default function staticFiles() {
  let publicDir
  return {
    name: 'static-files',
    hooks: {
      'astro:config:done': ({ config }) => {
        publicDir = fileURLToPath(config.publicDir)
      },
      'astro:build:start': async ({ logger }) => {
        const leftovers = await globby(NEXT_GENERATED, { cwd: publicDir, absolute: true })
        await Promise.all(leftovers.map((file) => fs.rm(file)))
        if (leftovers.length) logger.info(`Removed ${leftovers.length} Next.js files from public/`)
      },
      'astro:build:done': async ({ dir }) => {
        const outDir = fileURLToPath(dir)
        const relative = path.relative(process.cwd(), outDir)
        await fs.writeFile(path.join(outDir, 'sitemap.xml'), await buildSitemap(relative))

        await fs.mkdir(path.join(outDir, '404'), { recursive: true })
        await fs.copyFile(path.join(outDir, '404.html'), path.join(outDir, '404/index.html'))
      },
    },
  }
}
