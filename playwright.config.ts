import { defineConfig } from "@playwright/test";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.test.local", override: true });

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:3106",
    headless: true,
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -p 3106",
    url: "http://127.0.0.1:3106/api/health",
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      ...process.env,
      NODE_ENV: "production",
      APP_ENV: "development",
      NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3106",
      EMAIL_ADAPTER: "dev",
    },
  },
});
