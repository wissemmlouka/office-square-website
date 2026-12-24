import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e', timeout: 30_000, fullyParallel: true, reporter: 'list',
  use: { baseURL: 'http://localhost:4411', viewport: { width: 1366, height: 820 }, locale: 'fr-FR', trace: 'retain-on-failure' },
  webServer: { command: "python3 -m http.server 4411 -d dist", url: 'http://localhost:4411/', reuseExistingServer: true },
});
