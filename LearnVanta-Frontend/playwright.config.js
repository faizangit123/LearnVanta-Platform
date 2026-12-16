import { defineConfig } from '@playwright/test';
import { env } from 'node:process';

export default defineConfig({
  testDir: './tests',
  timeout: 90000,
  expect: { timeout: 12000 },
  retries: 0,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5181',
    channel: env.LEARN_BROWSER || undefined,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5181 --strictPort',
    url: 'http://127.0.0.1:5181',
    env: { VITE_API_BASE_URL: 'http://127.0.0.1:8013' },
  }
});
