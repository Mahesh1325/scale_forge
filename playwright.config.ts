import { defineConfig } from '@playwright/test'

const baseURL = process.env.SF_E2E_URL || 'http://127.0.0.1:4321'
export default defineConfig({
  testDir: './e2e',
  use: { baseURL, channel: process.env.SF_BROWSER_CHANNEL },
  webServer: process.env.SF_E2E_URL ? undefined : {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4321',
    url: baseURL,
    reuseExistingServer: false,
  },
})
