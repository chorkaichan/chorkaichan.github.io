// Serves post images as AVIF and WebP in several widths.
//
// Posts point to PNGs in public/ (`![alt](/static/images/x.png)`). astro:assets only optimizes
// images that are imported or written with a relative path, so these are converted here with sharp,
// the library astro:assets uses:
// - rehypePicture wraps each such <img> in a <picture> with AVIF and WebP srcsets,
// - after the build, the integration finds the /_img/ files the pages point to and writes them to
//   dist/_img/; `astro dev` encodes them when they are requested.
// The files are found in the built pages rather than recorded by rehypePicture, because Astro
// reuses the rendered HTML of unchanged posts and does not run the plugin for them again.
// The <img> keeps the PNG as its src, for browsers that read neither format.
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { globby } from 'globby'
import sharp from 'sharp'
import { visit } from 'unist-util-visit'

const PREFIX = '/static/images/'
const OUT = '/_img/'
// /_img/<path under /static/images/ without the extension>.<hash>-<width>.<format>
const OUT_PATTERN = /\/_img\/([\w/-]+)\.([0-9a-f]{8})-(\d+)\.(avif|webp)/g
// The widest a post image is shown is 1024px (PostSimple on xl screens); 1600 covers 762px
// (PostLayout on xl screens) on high-density screens without sending the full-size screenshots.
const WIDTHS = [480, 800, 1200, 1600]
const FORMATS = {
  avif: (image) => image.avif({ quality: 55, effort: 4 }),
  webp: (image) => image.webp({ quality: 80 }),
}
// The width of the post column, so that the browser picks the smallest file that fills it.
// PostLayout puts the post in 3 of the 4 grid columns on xl screens: (1024 - 3 * 24) / 4 * 3 + 2 * 24.
const SIZES = {
  PostLayout: '(min-width: 1280px) 762px, (min-width: 640px) 720px, calc(100vw - 32px)',
  PostSimple: '(min-width: 1280px) 1024px, (min-width: 640px) 720px, calc(100vw - 32px)',
}
// Bump the version when FORMATS change, so the cache does not return the old encodings.
const CACHE_DIR = path.join(process.cwd(), 'node_modules/.cache/pictures/v1')
const PUBLIC_DIR = path.join(process.cwd(), 'public')

const widthsFor = (width) => [...WIDTHS.filter((w) => w < width && w < 1600), Math.min(width, 1600)]

// AVIF and WebP srcsets for an image under /static/images/, in the given widths.
// The hash changes the file names when an image is replaced, so caches never serve the old one.
export function pictureSources(src, widths) {
  const hash = crypto
    .createHash('sha1')
    .update(readFileSync(path.join(PUBLIC_DIR, src)))
    .digest('hex')
    .slice(0, 8)
  const base = `${OUT}${src.slice(PREFIX.length).replace(/\.[^.]+$/, '')}.${hash}`
  return Object.keys(FORMATS).map((format) => ({
    type: `image/${format}`,
    srcset: widths.map((w) => `${base}-${w}.${format} ${w}w`).join(', '),
  }))
}

export function rehypePicture() {
  return (tree, file) => {
    const sizes = SIZES[file.data.astro?.frontmatter?.layout] ?? SIZES.PostLayout
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'img' || !parent || parent.tagName === 'picture') return
      const src = String(node.properties.src ?? '')
      const width = Number(node.properties.width)
      if (!src.startsWith(PREFIX) || !width) return
      const sources = pictureSources(src, widthsFor(width)).map(({ type, srcset }) => ({
        type: 'element',
        tagName: 'source',
        properties: { type, srcSet: srcset, sizes },
        children: [],
      }))
      parent.children[index] = {
        type: 'element',
        tagName: 'picture',
        properties: {},
        children: [...sources, node],
      }
    })
  }
}

// The PNG (or other source) under public/static/images/ that a /_img/ path was made from.
async function variantOf(out) {
  const [, name, , width, format] = new RegExp(OUT_PATTERN.source).exec(out) ?? []
  if (!name) return null
  const dir = path.join(PUBLIC_DIR, PREFIX, path.dirname(name))
  const base = path.basename(name)
  const entry = (await fs.readdir(dir).catch(() => [])).find(
    (f) => f.slice(0, f.lastIndexOf('.')) === base
  )
  return entry ? { file: path.join(dir, entry), width: Number(width), format } : null
}

// Encodes one variant, reusing node_modules/.cache/pictures/ between builds.
async function encode(out, { file, width, format }) {
  const cached = path.join(CACHE_DIR, out)
  try {
    return await fs.readFile(cached)
  } catch {
    const data = await FORMATS[format](sharp(file).resize({ width })).toBuffer()
    await fs.mkdir(path.dirname(cached), { recursive: true })
    await fs.writeFile(cached, data)
    return data
  }
}

export default function pictures() {
  return {
    name: 'pictures',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = req.url?.split('?')[0]
          const variant = url?.startsWith(OUT) && (await variantOf(url))
          if (!variant) return next()
          res.setHeader('Content-Type', `image/${variant.format}`)
          res.end(await encode(url, variant))
        })
      },
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir)
        const started = Date.now()
        const outs = new Set()
        for (const page of await globby('**/*.html', { cwd: outDir, absolute: true })) {
          for (const [out] of (await fs.readFile(page, 'utf8')).matchAll(OUT_PATTERN)) outs.add(out)
        }
        // A few at a time: AVIF encoding of the large screenshots takes most of the CPU.
        const queue = [...outs]
        const worker = async () => {
          for (let out = queue.shift(); out; out = queue.shift()) {
            const variant = await variantOf(out)
            if (!variant) throw new Error(`No source image for ${out}`)
            const target = path.join(outDir, out)
            await fs.mkdir(path.dirname(target), { recursive: true })
            await fs.writeFile(target, await encode(out, variant))
          }
        }
        await Promise.all(Array.from({ length: 4 }, worker))
        logger.info(`Wrote ${outs.size} images to ${OUT} in ${Date.now() - started}ms`)
      },
    },
  }
}
