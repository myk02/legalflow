/**
 * Runs the Convex backend and the Vite dev server with one command.
 * Usage: npm run dev:all
 */
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isWin = process.platform === "win32";

function loadDotEnv() {
  const envFile = path.join(root, ".env");
  if (!fs.existsSync(envFile)) return;
  for (const raw of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadDotEnv();

console.log("[dev] Running predev cleanup (ensure-dev-env)...");
try {
  execSync("node scripts/ensure-dev-env.mjs", { cwd: root, stdio: "inherit" });
} catch {
  console.warn("[dev] predev cleanup failed; continuing anyway.");
}

const children = [];
let shuttingDown = false;

function killAll() {
  for (const child of children) {
    if (child.exitCode !== null || child.killed) continue;
    try {
      if (isWin) {
        execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: "ignore" });
      } else {
        child.kill("SIGTERM");
      }
    } catch {
      // child already gone
    }
  }
}

function attachLabel(child, label) {
  const tag = `[${label}] `;
  const pipe = (stream) => {
    let buffer = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      buffer += chunk.replace(/\r\n/g, "\n");
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) process.stdout.write(tag + line + "\n");
    });
    stream.on("end", () => {
      if (buffer) process.stdout.write(tag + buffer + "\n");
      buffer = "";
    });
  };
  pipe(child.stdout);
  pipe(child.stderr);
}

function start(label, command) {
  console.log(`[dev] Starting ${label}: ${command}`);
  const child = spawn(command, {
    cwd: root,
    shell: true,
    stdio: ["inherit", "pipe", "pipe"],
    env: process.env,
  });
  attachLabel(child, label);
  child.on("exit", (code) => {
    if (shuttingDown) return;
    shuttingDown = true;
    killAll();
    console.error(`[dev] ${label} exited (code ${code ?? "signal"}); stopping all dev processes.`);
    process.exit(code ?? 1);
  });
  children.push(child);
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n[dev] Received ${signal}; stopping backend and frontend...`);
    killAll();
    process.exit(0);
  });
}
process.on("exit", () => {
  if (!shuttingDown) killAll();
});

start("convex", "npx convex dev");
start("vite", `npx vite${isWin ? "" : ""}`);

console.log(
  "[dev] Both processes running. Press Ctrl+C to stop everything.\n" +
    "[dev] NOTE: First run of `convex dev` may ask you to log in / pick a project in this terminal.",
);
