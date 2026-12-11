import { defineConfig } from '@playwright/test';

const deployedURL = process.env.WILDTIME_PAGES_URL;
if (deployedURL !== undefined && !deployedURL.trim()) {
  throw new Error('WILDTIME_PAGES_URL must contain the deployed site URL');
}

export default defineConfig({
  testDir: './tests/pages',
  timeout: 60_000,
  workers: 1,
  reporter: 'list',
  outputDir: 'test-results/pages',
  use: {
    baseURL: deployedURL ?? 'http://127.0.0.1:4175/little-game/',
    headless: false,
    viewport: { width: 1100, height: 740 },
    launchOptions: { args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'] },
    screenshot: 'only-on-failure',
  },
  webServer: deployedURL ? undefined : {
    command: 'npx vite preview --mode pages --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175/little-game/',
    reuseExistingServer: false,
  },
});
