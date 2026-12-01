// remark and rehype plugins for the posts. They set hast names and properties, so plain .md files
// and .mdx files get the same HTML.
import fs from 'node:fs'
import path from 'node:path'
import { imageSize } from 'image-size'
import { SKIP, visit } from 'unist-util-visit'

// ```js:title.js puts <div class="remark-code-title">title.js</div> before the code block.
export function remarkCodeTitles() {
  return (tree) =>
    visit(tree, 'code', (node, index, parent) => {
      const lang = node.lang || ''
      const colon = lang.indexOf(':')
      if (colon < 0) return
      const title = lang.slice(colon + 1)
      if (!title) return
      parent.children.splice(index, 0, {
        type: 'paragraph',
        data: { hName: 'div', hProperties: { className: ['remark-code-title'] } },
        children: [{ type: 'text', value: title }],
      })
      node.lang = lang.slice(0, colon)
      return index + 2
    })
}

// A paragraph with a local image becomes <div><img ... width height></div>. The
// paragraph keeps only the image.
export function remarkImageSize() {
  const publicDir = path.join(process.cwd(), 'public')
  return (tree) => {
    // The first image is often in the first screen, where lazy loading only delays it.
    let first = true
    visit(
      tree,
      (node) => node.type === 'paragraph' && node.children.some((n) => n.type === 'image'),
      (node) => {
        const image = node.children.find((n) => n.type === 'image')
        const file = path.join(publicDir, image.url)
        if (!image.url.startsWith('/') || !fs.existsSync(file)) return
        const { width, height } = imageSize(fs.readFileSync(file))
        image.data = {
          ...image.data,
          hProperties: { loading: first ? 'eager' : 'lazy', decoding: 'async', width, height },
        }
        first = false
        node.data = { ...node.data, hName: 'div' }
        node.children = [image]
      }
    )
  }
}

// Links that leave the site open in a new tab.
export function rehypeExternalLinks() {
  return (tree) =>
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'a') return
      const href = String(node.properties.href ?? '')
      if (!href || href.startsWith('/') || href.startsWith('#')) return
      node.properties = { target: '_blank', rel: ['noopener', 'noreferrer'], ...node.properties }
    })
}

// Code blocks are wrapped in <div class="relative"><pre>, and the class of <pre> is dropped.
export function rehypePreWrapper() {
  return (tree) =>
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || !parent) return
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['relative'] },
        children: [{ ...node, properties: {} }],
      }
      return [SKIP, index + 1]
    })
}

// Sets `hasMath` in the post's frontmatter when rehype-katex rendered math, so that only those
// pages load the KaTeX stylesheet.
export function rehypeMathFlag() {
  return (tree, file) => {
    let hasMath = false
    visit(tree, 'element', (node) => {
      if (node.properties?.className?.includes?.('katex')) {
        hasMath = true
        return false
      }
    })
    if (file.data.astro?.frontmatter) file.data.astro.frontmatter.hasMath = hasMath
  }
}
