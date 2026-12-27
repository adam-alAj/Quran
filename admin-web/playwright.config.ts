import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const currentDir = process.cwd();
const adminWebDir =
  path.basename(currentDir) === "admin-web"
    ? currentDir
    : path.join(currentDir, "admin-web");
const e2eDir = path.join(adminWebDir, "e2e");

export default defineConfig({
  testDir: e2eDir,
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer:
    process.env.QRL_E2E_EXTERNAL_SERVER === "true"
      ? undefined
      : {
          // Start Vite directly so Playwright can stop the process cleanly on Windows.
          command: `"${process.execPath}" "${path.join(adminWebDir, "..", "node_modules", "vite", "bin", "vite.js")}" --host 127.0.0.1 --port 4173 --strictPort`,
          cwd: adminWebDir,
          url: "http://127.0.0.1:4173",
          reuseExistingServer: !process.env.CI,
          timeout: 30_000,
        },
});
