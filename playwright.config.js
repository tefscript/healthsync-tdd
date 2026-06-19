import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:3001',
    headless: true,
  },
  webServer: {
    command: 'node src/server.js',
    url: 'http://localhost:3001',
    reuseExistingServer: false,
    timeout: 15000,
    env: {
      PORT: '3001',
      NODE_ENV: 'test',
    },
  },
});
