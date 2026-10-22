import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e-ct02',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:4175/chronotop/beta/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1366, height: 900 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } }],
  webServer: {
    command: 'npm run build:pages && npm run preview -w packages/client -- --host 127.0.0.1 --port 4175 --strictPort',
    env: { VITE_BASE_PATH: '/chronotop/beta/' },
    url: 'http://127.0.0.1:4175/chronotop/beta/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
