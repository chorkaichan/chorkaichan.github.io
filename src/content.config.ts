import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

// Posts are shared with the Next.js build: data/blog/<locale>/<slug>.md(x).
// The entry id is `<locale>/<slug>`.
const blog = defineCollection({
  loader: glob({
    pattern: '{ja,en}/**/*.{md,mdx}',
    base: './data/blog',
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, ''),
  }),
  schema: z.object({
    title: z.string(),
    // Kept as written (`'2026-12-01'`), because lib/publish.js reads a date without a time
    // as midnight in Japan.
    date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}/), z.date()]),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    summary: z.string().optional(),
    lastmod: z.union([z.string(), z.date()]).optional(),
    images: z.array(z.string()).optional(),
    authors: z.array(z.string()).optional(),
    layout: z.string().optional(),
    canonicalUrl: z.string().optional(),
  }),
})

// Author profiles: data/authors/<locale>/<name>.md. The entry id is `<locale>/<name>`.
const authors = defineCollection({
  loader: glob({
    pattern: '{ja,en}/**/*.{md,mdx}',
    base: './data/authors',
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, ''),
  }),
  schema: z.object({
    name: z.string(),
    avatar: z.string().optional(),
    occupation: z.string().optional(),
    company: z.string().optional(),
    email: z.string().optional(),
    twitter: z.string().optional(),
    linkedin: z.string().optional(),
    github: z.string().optional(),
    layout: z.string().optional(),
  }),
})

export const collections = { blog, authors }
