import { spawn } from "node:child_process";
import { request } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const adminWebDir = path.dirname(fileURLToPath(import.meta.url));
const repositoryDir = path.resolve(adminWebDir, "..");
const playwrightPath = path.join(
  repositoryDir,
  "node_modules",
  "playwright",
  "cli.js",
);
const baseUrl = "http://127.0.0.1:4173/";

function probeServer() {
  return new Promise((resolve, reject) => {
    const requestHandle = request(
      baseUrl,
      { agent: false, timeout: 1_000 },
      (response) => {
        response.resume();
        response.once("end", () =>
          resolve(response.statusCode >= 200 && response.statusCode < 300),
        );
      },
    );
    requestHandle.once("error", reject);
    requestHandle.once("timeout", () =>
      requestHandle.destroy(new Error("Vite readiness check timed out.")),
    );
    requestHandle.end();
  });
}

function waitForExit(child) {
  if (child.exitCode !== null) return Promise.resolve(child.exitCode);
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
}

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      if (await probeServer()) return;
      lastError = new Error("Vite readiness probe returned a non-2xx status.");
    } catch (error) {
      lastError = error;
    }

    await delay(200);
  }

  throw new Error(
    `Vite did not become ready: ${lastError?.message ?? "timeout"}`,
  );
}

const vite = await createServer({
  configFile: path.join(adminWebDir, "vite.config.ts"),
  root: adminWebDir,
  server: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
});

let result = 1;
try {
  await vite.listen();
  await waitForServer();
  const playwright = spawn(process.execPath, [playwrightPath, "test"], {
    cwd: adminWebDir,
    env: { ...process.env, QRL_E2E_EXTERNAL_SERVER: "true" },
    stdio: "inherit",
    windowsHide: true,
  });
  result = await waitForExit(playwright);
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
} finally {
  await vite.close();
}

process.exitCode = result;
