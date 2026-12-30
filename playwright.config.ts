import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  workers: 2,
  reporter: 'line',
  use: {
    baseURL: process.env.TEST_URL || 'https://store.example',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    reducedMotion: 'reduce',
    actionTimeout: 15000,
  },
})
