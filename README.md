# musicolare tech blog

The source of [chorkaichan.github.io](https://chorkaichan.github.io), a tech blog in Japanese and English.
It is a static site built with [Astro](https://astro.build/) and [Tailwind CSS](https://tailwindcss.com/), and published on GitHub Pages.

## Development

```bash
yarn            # install the dependencies
yarn dev        # start the dev server at http://localhost:4321
yarn build      # build the static site into out/
yarn serve      # serve out/ to check the build
yarn compose    # create a new post in data/blog/ja/ and data/blog/en/
yarn lint       # run ESLint (with --fix)
```

The CI builds with Node.js 24.

## Languages

Every page has a Japanese and an English version, at `/ja/...` and `/en/...`.

- Pages are in `src/pages/[locale]/`.
- The UI text of both languages is in `data/i18n.js`.
- A URL without a language (`/`, `/blog/<slug>/`, and the URLs from before the site was bilingual) sends the visitor to their language with a small inline script (`src/layouts/LocaleRedirect.astro`). The language is the one picked earlier with the language switch, or else the browser's.

## Writing a post

Put the post in `data/blog/ja/` and its translation in `data/blog/en/`, with the same file name (`202612-early.md`).
The file name becomes the slug: `/ja/blog/202612-early/` and `/en/blog/202612-early/`.
`yarn compose` asks for the title, file name, languages and the other fields, and writes a post with only the front matter into the folder of each chosen language.

```yaml
---
title: テックブログをはじめます
date: '2021-11-19'
tags: ['雑記', '開発状況']
draft: false
summary: 'A line shown in the post list and in social cards.'
---
```

`title` and `date` are required.
The other fields are `tags`, `draft`, `summary`, `lastmod`, `images` (social card images), `authors` (file names in `data/authors/<locale>/`, `default` if omitted), `layout` (`PostLayout` or `PostSimple`) and `canonicalUrl`.
The schema is in `src/content.config.ts`.

### Images

Put the images of a post in `public/static/images/` as `YYYY_MM_DD_NN.png`.
To show a different image in the English post, put it under the same name in `public/static/images/en/`.

After the build, `src/integrations/pictures.mjs` encodes the post images into AVIF and WebP in up to four widths, and the posts load them through `<picture>`.
The encoded files are cached in `node_modules/.cache/pictures`.

### Scheduled posts

A post is published when `draft` is not `true` and its `date` has come.
A `date` without a time, such as `'2026-12-01'`, goes public at 00:00 JST.
Until then the post gets no page and stays out of the lists, tags, feeds, and sitemap.

GitHub Actions rebuilds the site every day at 23:40 JST (see `.github/workflows/main.yml`), and the build counts posts dated within 30 minutes as published.
GitHub starts the build a few minutes late, so the next day's posts usually appear a little before midnight.
The text of a scheduled post is readable on GitHub once it is on `main`.

To see scheduled posts locally, run `SHOW_SCHEDULED_POSTS=1 yarn dev`.

To see them on the web, open a pull request. Vercel deploys a preview of every branch except `main`, and `vercel.json` builds the preview with `SHOW_SCHEDULED_POSTS=1`.
Vercel posts the preview URL on the pull request.
The preview is only for checking posts before they go public:

- Every response has `X-Robots-Tag: noindex, nofollow`, so search engines do not index it.
- Keep Vercel Authentication on for preview deployments (Project Settings → Deployment Protection), so that only signed-in members of the Vercel team can open it.
- The production site stays on GitHub Pages, and `main` is not deployed to Vercel.

## Where things are

| Path                                             | What it holds                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `src/pages/`                                     | Pages. `[locale]/` holds the pages of each language; the others redirect to them.      |
| `src/layouts/`                                   | Page layouts: `BaseLayout`, `PostLayout`, `PostSimple`, `ListLayout`, `LocaleRedirect` |
| `src/components/`                                | Shared components: header, footer, comments, analytics, and so on                      |
| `src/integrations/`                              | Build steps: post image encoding, the sitemap and the 404 page                         |
| `src/lib/`, `lib/`                               | Post loading, Markdown plugins, feeds, publish dates, i18n helpers                     |
| `data/blog/{ja,en}/`                             | Posts                                                                                  |
| `data/authors/{ja,en}/`                          | Author profiles                                                                        |
| `data/siteMetadata.js`                           | Site title, URLs, social links, analytics, and comments                                |
| `data/i18n.js`                                   | UI text in both languages                                                              |
| `data/headerNavLinks.js`, `data/projectsData.js` | Header links and the projects page                                                     |
| `css/`                                           | Tailwind and code block styles                                                         |
| `public/static/`                                 | Images, favicons, and other static files                                               |

Comments use Disqus, and analytics use Google Analytics (GA4) and Plausible.
Both are set in `data/siteMetadata.js`.

## Deploy

`yarn build` writes the static site to `out/`.
GitHub Actions (`.github/workflows/main.yml`) builds the site and publishes `out/` to GitHub Pages on every push to `main` and once a day.
Vercel builds previews of every branch except `main` (see `vercel.json`).

## Credits

The site started from [Tailwind Nextjs Starter Blog](https://github.com/timlrx/tailwind-nextjs-starter-blog) by Timothy Lin, and was later moved from Next.js to Astro.
The design and the starter's code are used under the [MIT License](LICENSE).
