// Give `npx playwright ...` from the repository root the same scoped config
// used by the admin-web workspace. Without this entry point Playwright falls
// back to scanning the repository and loads Vitest unit-test files.
export { default } from "./admin-web/playwright.config.ts";
