// Shared settings for the Astro pages.
import { createRequire } from 'node:module'
import path from 'node:path'

// data/siteMetadata.js is CommonJS for the Next.js config and scripts. The bundled page code
// does not live next to it, so it is loaded from the project root.
const require = createRequire(import.meta.url)
export const siteMetadata = require(path.join(process.cwd(), 'data/siteMetadata.js'))
