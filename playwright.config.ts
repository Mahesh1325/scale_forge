import { defineConfig } from '@playwright/test'

const baseURL = process.env.SF_E2E_URL || 'http://127.0.0.1:4321'
export default defineConfig({
  testDir: './e2e',
  timeout: process.env.SF_E2E_URL ? 120_000 : 30_000,
  // Allow the five-second template fetch to fall back and render the bundled starter.
  expect: { timeout: process.env.SF_E2E_URL ? 30_000 : 10_000 },
  use: {
    baseURL,
    browserName: process.env.SF_BROWSER_CHANNEL === 'firefox' ? 'firefox' : 'chromium',
    channel: process.env.SF_BROWSER_CHANNEL === 'firefox' ? undefined : process.env.SF_BROWSER_CHANNEL,
  },
  webServer: process.env.SF_E2E_URL ? undefined : {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4321',
    url: baseURL,
    reuseExistingServer: false,
  },
})
