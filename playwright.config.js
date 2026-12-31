import { defineConfig, devices } from '@playwright/test'

// Runs against the Compose stack: the frontend at https://localhost:7165 and the Entra ID stub
// at https://entra-stub.localhost:8443. Their certificates come from a throwaway CA, so the
// browser is told to accept them.
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { resultsDir: 'allure-results' }]
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://localhost:7165',
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
})
