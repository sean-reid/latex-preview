import { defineConfig, devices } from '@playwright/test';

// The suite runs against the production build served by `vite preview`, never
// the dev server: the build injects the CSP header and skips the HMR client,
// so preview is what users actually get.
export default defineConfig({
  testDir: 'tests/e2e',
  // The first compile in a fresh page downloads the ~10 MB format file from
  // the local server and instantiates the wasm engine, so compile-heavy tests
  // get a generous budget.
  timeout: 180_000,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://127.0.0.1:4173',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /mobile\.spec\.ts/,
    },
    {
      // Phone-sized viewport; still Chromium, since that is the only browser
      // installed here. The device descriptor defaults to WebKit, so the
      // browserName override matters.
      name: 'mobile',
      use: { ...devices['iPhone 14'], browserName: 'chromium' },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: {
    // --host 127.0.0.1 forces an IPv4 bind; plain `localhost` can resolve to
    // ::1 only, which the readiness probe below would never reach.
    command:
      'pnpm exec vite build && pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
