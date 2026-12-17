import { defineConfig, devices } from '@playwright/test';

// End-to-end tests (05-test-plan.md): the whole app in a real browser.
// `npx playwright test` starts the backend and the frontend by itself,
// or reuses them if they're already running locally.
export default defineConfig({
  testDir: './e2e',
  // One test at a time: every test resets the same database.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm start --prefix ../ecommerce-backend',
      url: 'http://localhost:3000/api/products',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
