import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals:true,
    setupFiles: './setupTests.ts',
    // e2e/ holds Playwright tests, which run with `npx playwright test`, not Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  }
});