import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// Also checks the shared folder, which is why `npm run lint` runs it from the folder above.
export default defineConfig([
  globalIgnores(['backend/src/generated']),
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ['backend/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
])
