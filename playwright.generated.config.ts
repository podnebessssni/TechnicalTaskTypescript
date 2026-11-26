import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './generated-tests',
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/generated', open: 'never' }]],
  use: {
    baseURL: process.env.SAUCEDEMO_URL ?? 'https://www.saucedemo.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
