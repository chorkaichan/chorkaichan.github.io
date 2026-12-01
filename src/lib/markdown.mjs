// remark and rehype plugins that make Astro render posts with the same HTML as lib/mdx.js and
// components/MDXComponents.js. The Next.js plugins emit JSX nodes, which plain .md files cannot
// hold, so these versions set hast names and properties instead.
import fs from 'node:fs'
import path from 'node:path'
import { imageSize } from 'image-size'
import { SKIP, visit } from 'unist-util-visit'

// ```js:title.js puts <div class="remark-code-title">title.js</div> before the code block,
// as lib/remark-code-title.js does.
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

// A paragraph with a local image becomes <div><img ... width height></div>, as
// lib/remark-img-to-jsx.js and components/Image.js render it. Like the Next.js version, the
// paragraph keeps only the image.
export function remarkImageSize() {
  const publicDir = path.join(process.cwd(), 'public')
  return (tree) =>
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
          hProperties: { loading: 'lazy', decoding: 'async', width, height },
        }
        node.data = { ...node.data, hName: 'div' }
        node.children = [image]
      }
    )
}

// Links that leave the site open in a new tab, as components/Link.js does.
export function rehypeExternalLinks() {
  return (tree) =>
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'a') return
      const href = String(node.properties.href ?? '')
      if (!href || href.startsWith('/') || href.startsWith('#')) return
      node.properties = { target: '_blank', rel: ['noopener', 'noreferrer'], ...node.properties }
    })
}

// Code blocks are wrapped in <div class="relative"><pre>, as components/Pre.js renders them.
// Pre.js drops the class of <pre>, so this does too.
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
// pages load the KaTeX stylesheet, as components/MDXComponents.js does.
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
