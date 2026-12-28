import { defineConfig } from '@playwright/test'

const baseURL = 'http://pizza.test'
export default defineConfig({
  testDir: 'tests/browser',
  use: { baseURL, trace: 'retain-on-failure' },
  workers: 1,
  timeout: 60000,
})
