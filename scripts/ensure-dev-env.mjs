/**
 * Runs before `npm run dev` to prevent recurring local dev failures:
 * - Removes tmp/chrome-debug-profile (Chrome locks files → Vite EBUSY crashes)
 * - Frees port 8080 when a stale Vite/Node process is still listening
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { platform } from "node:os";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmpDir = path.join(root, "tmp");
const chromeProfile = path.join(tmpDir, "chrome-debug-profile");
const devPort = Number(process.env.VITE_DEV_PORT || 8080);

function rmDirSafe(dir) {
  if (!fs.existsSync(dir)) return;
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    console.log(`[predev] Removed ${path.relative(root, dir)}`);
  } catch (err) {
    console.warn(
      `[predev] Could not remove ${path.relative(root, dir)} (${err.code || err.message}).`,
      "Close Chrome if it is using that profile, then run dev again.",
    );
  }
}

function freePortWin32(port) {
  try {
    const out = execSync(`netstat -ano -p tcp | findstr :${port}`, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });
    const pids = new Set();
    for (const line of out.split(/\r?\n/)) {
      if (!/LISTENING/i.test(line)) continue;
      const pid = line.trim().split(/\s+/).at(-1);
      if (pid && /^\d+$/.test(pid) && pid !== "0") pids.add(pid);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore" });
        console.log(`[predev] Freed port ${port} (stopped PID ${pid})`);
      } catch {
        /* process may have already exited */
      }
    }
  } catch {
    /* nothing listening */
  }
}

function freePortUnix(port) {
  try {
    const out = execSync(`lsof -ti tcp:${port}`, { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
    for (const pid of out.trim().split(/\s+/).filter(Boolean)) {
      try {
        process.kill(Number(pid), "SIGTERM");
        console.log(`[predev] Freed port ${port} (stopped PID ${pid})`);
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* nothing listening */
  }
}

rmDirSafe(chromeProfile);

if (platform() === "win32") freePortWin32(devPort);
else freePortUnix(devPort);
