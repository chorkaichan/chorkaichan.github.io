// Creates a new post: data/blog/<locale>/<slug>.<ext> for each chosen locale.
// Run with `yarn compose`.
import fs from 'fs'
import path from 'path'
import inquirer from 'inquirer'

const root = process.cwd()
const LOCALES = ['ja', 'en']

const listNames = (dir, filter = () => true) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter(filter)
        .map((file) => path.parse(file).name)
        .sort()
    : []

// Author profiles are data/authors/<locale>/<name>.md. List every name found in any locale.
const getAuthors = () => [
  ...new Set(LOCALES.flatMap((locale) => listNames(path.join(root, 'data', 'authors', locale)))),
]

// Post layouts are the src/layouts/Post*.astro files (PostLayout, PostSimple).
const getLayouts = () =>
  listNames(path.join(root, 'src', 'layouts'), (file) => /^Post.*\.astro$/.test(file))

// Today in Japan, as the site reads a date without a time as midnight JST.
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' })

// A YAML string in single quotes ('' escapes a quote).
const quote = (value) => `'${String(value).replace(/'/g, "''")}'`

const toSlug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, '')
    .trim()
    .replace(/[ -]+/g, '-')

export const genFrontMatter = (answers, date = today()) => {
  const tags = answers.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
  const lines = [
    '---',
    `title: ${quote(answers.title || 'Untitled')}`,
    `date: '${date}'`,
    `tags: [${tags.map(quote).join(', ')}]`,
    `draft: ${answers.draft === 'yes'}`,
    `summary: ${quote(answers.summary)}`,
  ]
  if (answers.authors.length > 0) {
    lines.push(`authors: [${answers.authors.map(quote).join(', ')}]`)
  }
  if (answers.layout && answers.layout !== 'PostLayout') {
    lines.push(`layout: ${answers.layout}`)
  }
  lines.push('---', '')
  return lines.join('\n')
}

export const postPaths = (slug, locales, extension) =>
  locales.map((locale) => path.join('data', 'blog', locale, `${slug}.${extension}`))

// Writes every file, or none if one of them already exists.
export const writePosts = (filePaths, content) => {
  const existing = filePaths.filter((filePath) => fs.existsSync(path.join(root, filePath)))
  if (existing.length > 0) {
    throw new Error(`Already exists: ${existing.join(', ')}`)
  }
  for (const filePath of filePaths) {
    fs.writeFileSync(path.join(root, filePath), content, { flag: 'wx' })
  }
}

const main = async () => {
  const answers = await inquirer.prompt([
    {
      name: 'title',
      message: 'Enter post title:',
      type: 'input',
    },
    {
      name: 'slug',
      message: 'Enter the file name, which becomes the URL (e.g. 202612-early):',
      type: 'input',
      default: (answers) => toSlug(answers.title) || undefined,
      validate: (slug) =>
        /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || 'Use lowercase letters, digits and hyphens.',
    },
    {
      name: 'locales',
      message: 'Choose languages:',
      type: 'checkbox',
      choices: LOCALES.map((locale) => ({ value: locale, checked: true })),
      validate: (locales) => locales.length > 0 || 'Choose at least one language.',
    },
    {
      name: 'extension',
      message: 'Choose post extension:',
      type: 'select',
      choices: ['md', 'mdx'],
    },
    {
      name: 'authors',
      message: 'Choose authors (none means default):',
      type: 'checkbox',
      choices: getAuthors(),
    },
    {
      name: 'summary',
      message: 'Enter post summary:',
      type: 'input',
    },
    {
      name: 'draft',
      message: 'Set post as draft?',
      type: 'select',
      choices: ['yes', 'no'],
    },
    {
      name: 'tags',
      message: 'Any Tags? Separate them with , or leave empty if no tags.',
      type: 'input',
    },
    {
      name: 'layout',
      message: 'Select layout',
      type: 'select',
      choices: getLayouts(),
    },
  ])

  const filePaths = postPaths(answers.slug, answers.locales, answers.extension)
  writePosts(filePaths, genFrontMatter(answers))
  for (const filePath of filePaths) {
    console.log(`Blog post generated successfully at ${filePath}`)
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    if (error.name === 'ExitPromptError') return
    console.error(error.message)
    process.exitCode = 1
  })
}
