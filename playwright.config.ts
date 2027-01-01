import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  use: {
    ...devices['Pixel 5'],
    viewport: { width: 360, height: 740 },
    baseURL: 'http://localhost:3100',
  },
  webServer: [
    { command: 'node tests/e2e/fake-ai.mjs', url: 'http://localhost:3199', reuseExistingServer: false },
    {
      command: 'npm run build && npm run start -- -p 3100',
      url: 'http://localhost:3100',
      reuseExistingServer: false,
      timeout: 180_000,
      // Point the app at the stand-in, so a test run can never reach the paid service.
      env: { ANTHROPIC_BASE_URL: 'http://localhost:3199', ANTHROPIC_API_KEY: 'test-only' },
    },
  ],
});
