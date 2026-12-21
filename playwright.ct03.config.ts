import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: ['e2e-ct02/**/*.spec.ts','e2e-ct03/**/*.spec.ts'], workers:1, retries:0,
  forbidOnly:!!process.env.CI, reporter:'list', timeout:45_000,
  outputDir:process.env.CT03_TEST_OUTPUT??'test-results/ct03',
  use:{baseURL:'http://127.0.0.1:4176/chronotop/beta/',trace:'retain-on-failure',screenshot:'only-on-failure'},
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } },
    { name: 'webkit', testMatch: ['**/map-resize.spec.ts','**/inquiry.spec.ts'], use: { browserName: 'webkit', isMobile: true } },
    { name: 'firefox', testMatch: ['**/map-resize.spec.ts','**/inquiry.spec.ts'], use: { browserName: 'firefox' } },
  ],
  webServer:{command:'npm run build:pages && npm run preview -w packages/client -- --host 127.0.0.1 --port 4176 --strictPort',env:{VITE_BASE_PATH:'/chronotop/beta/'},url:'http://127.0.0.1:4176/chronotop/beta/',reuseExistingServer:!!process.env.CT03_REUSE_SERVER,timeout:120_000},
});
