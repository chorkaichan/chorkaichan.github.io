import { defineConfig, globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import globals from 'globals'
import prettierRecommended from 'eslint-plugin-prettier/recommended'

// Lints the JavaScript files. The .astro and .ts files are checked by the Astro build.
export default defineConfig([
  js.configs.recommended,
  prettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'prettier/prettier': 'error',
      'no-unused-vars': 0,
    },
  },
  globalIgnores(['out/**', '.astro/**', 'public/**', 'node_modules/**']),
])
