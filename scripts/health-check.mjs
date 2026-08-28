#!/usr/bin/env node
/**
 * LegalFlow Autonomous Health Check
 *
 * Tracks codebase changes and identifies bugs, broken functionality, and security issues.
 *
 * Usage:
 *   node scripts/health-check.mjs                    # Check working tree changes (fast)
 *   node scripts/health-check.mjs --full              # Full codebase scan (thorough)
 *   node scripts/health-check.mjs --ci                # Exit with error code on findings
 *   node scripts/health-check.mjs --watch             # Watch mode (re-runs on file changes)
 *   node scripts/health-check.mjs --output=json       # JSON output for CI pipelines
 *   node scripts/health-check.mjs --output=quiet      # Minimal output
 *   node scripts/health-check.mjs --output=markdown   # Markdown report with full details
 *   node scripts/health-check.mjs --skip-ts           # Skip TypeScript checking
 *   node scripts/health-check.mjs --skip-lint         # Skip ESLint
 *   node scripts/health-check.mjs --skip-tests        # Skip test suite
 *   node scripts/health-check.mjs --focus=convex      # Only scan convex/ directory
 *   node scripts/health-check.mjs --focus=src         # Only scan src/ directory
 */

import { execSync } from "child_process";
import { readFileSync, existsSync, writeFileSync, statSync, appendFileSync, mkdirSync, watch } from "fs";
import { resolve, relative, dirname, basename } from "path";

// ============================================================
// CONFIG
// ============================================================

const ROOT = resolve(import.meta.dirname, "..");
const STATE_FILE = resolve(ROOT, "tmp", "health-check-state.json");
const LOG_FILE = resolve(ROOT, "tmp", "health-check-log.jsonl");

const args = process.argv.slice(2);
const FULL_SCAN = args.includes("--full");
const CI_MODE = args.includes("--ci");
const WATCH_MODE = args.includes("--watch");
const OUTPUT_JSON = args.includes("--output=json");
const OUTPUT_QUIET = args.includes("--output=quiet");
const OUTPUT_MARKDOWN = args.includes("--output=markdown");
const OUTPUT_FORMAT = OUTPUT_JSON ? "json" : OUTPUT_MARKDOWN ? "markdown" : OUTPUT_QUIET ? "quiet" : "pretty";
const SKIP_TS = args.includes("--skip-ts");
const SKIP_LINT = args.includes("--skip-lint");
const SKIP_TESTS = args.includes("--skip-tests");
const FOCUS = args.find((a) => a.startsWith("--focus="))?.split("=")[1] || null;

// ============================================================
// STATE
// ============================================================

const START_TIME = Date.now();
const results = [];

function elapsed() { return ((Date.now() - START_TIME) / 1000).toFixed(1); }

function loadState() {
  try {
    if (existsSync(STATE_FILE)) return JSON.parse(readFileSync(STATE_FILE, "utf-8"));
  } catch {}
  return { lastCommitHash: "", lastScan: 0, findingsCount: 0 };
}

function saveState(state) {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch {}
}

function logResult(result) {
  results.push(result);
  try {
    mkdirSync(dirname(LOG_FILE), { recursive: true });
    appendFileSync(LOG_FILE, JSON.stringify({ ...result, timestamp: new Date().toISOString() }) + "\n", "utf-8");
  } catch {}
}

// ============================================================
// UTILITIES
// ============================================================

function run(cmd, options = {}) {
  try {
    const out = execSync(cmd, {
      cwd: ROOT, encoding: "utf-8", maxBuffer: 50 * 1024 * 1024, windowsHide: true, ...options,
    });
    const stdout = (typeof out === "string" ? out : out.stdout || "").toString().trim();
    return { stdout, stderr: "", exitCode: 0 };
  } catch (e) {
    const stdout = (e.stdout || "").toString().trim();
    const stderr = (e.stderr || "").toString().trim();
    return { stdout, stderr, exitCode: e.status || 1 };
  }
}

function getChangedFiles() {
  if (FULL_SCAN) {
    return run('git ls-files "*.ts" "*.tsx" "*.js" "*.jsx" "*.mjs" "*.cjs" 2>nul').stdout.split("\n").filter(Boolean);
  }

  const staged = run("git diff --cached --name-only 2>nul");
  const working = run("git diff --name-only 2>nul");
  const modified = [...new Set([
    ...(staged.stdout || "").split("\n").filter(Boolean),
    ...(working.stdout || "").split("\n").filter(Boolean),
  ])];

  const untracked = run("git ls-files --others --exclude-standard 2>nul");
  const untrackedSrc = (untracked.stdout || "").split("\n")
    .filter(Boolean)
    .filter((f) => /\.(ts|tsx|js|jsx|mjs)$/.test(f));

  const all = [...new Set([...modified, ...untrackedSrc])];

  if (FOCUS === "convex") return all.filter((f) => f.startsWith("convex/"));
  if (FOCUS === "src") return all.filter((f) => f.startsWith("src/"));
  return all;
}

function getFileCategories(changedFiles) {
  return {
    convex: changedFiles.filter((f) => f.startsWith("convex/") && f.endsWith(".ts")),
    src: changedFiles.filter((f) => f.startsWith("src/") && /\.(ts|tsx|js|jsx)$/.test(f)),
    tests: changedFiles.filter((f) => f.includes("__tests__") || /\.(test|spec)\./.test(f)),
    env: changedFiles.filter((f) => f.startsWith(".env")),
  };
}

function plural(n, w) { return n === 1 ? w : `${w}s`; }

const color = (c) => (t) => `\x1b[${c}m${t}\x1b[0m`;
const red = color(31), green = color(32), yellow = color(33), blue = color(34), bold = color(1), dim = color(2), cyan = color(36);

function getContextLine(content, index) {
  return content.slice(0, index).split("\n").length;
}

// ============================================================
// CHECK: Git Change Analysis
// ============================================================

function checkGitChanges() {
  const step = { name: "Git Change Analysis", severity: "info", findings: [] };

  step.currentCommit = run("git rev-parse HEAD 2>nul").stdout || "unknown";
  step.branch = run("git rev-parse --abbrev-ref HEAD 2>nul").stdout || "unknown";

  const status = run("git status --short 2>nul");
  const uncommitted = (status.stdout || "").split("\n").filter(Boolean);
  step.uncommittedCount = uncommitted.length;

  if (uncommitted.length > 0) {
    step.findings.push({
      severity: "info",
      message: `${uncommitted.length} uncommitted ${plural(uncommitted.length, "change")}`,
      details: uncommitted.slice(0, 20).join("\n"),
    });
  }

  const ahead = run("git rev-list --count main...HEAD 2>nul");
  if (ahead.stdout) {
    const n = parseInt(ahead.stdout) || 0;
    if (n > 5) {
      step.findings.push({
        severity: "warn",
        message: `${n} commits ahead of main — consider merging frequently`,
      });
    }
  }

  step.status = "pass";
  return step;
}

// ============================================================
// CHECK: TypeScript Compilation
// ============================================================

function checkTypeScript() {
  const step = { name: "TypeScript Check", severity: "error", findings: [] };

  const result = run("npx tsc --noEmit 2>&1", { timeout: 180000 });
  const lines = (result.stdout + "\n" + result.stderr).split("\n").filter(Boolean);

  if (result.exitCode === 0) {
    step.status = "pass";
    step.findings.push({ severity: "success", message: "No TypeScript errors" });
    return step;
  }

  step.status = "fail";

  const errors = lines.filter((l) => l.includes("error TS") || /:\d+:\d+[ -]+error/.test(l));
  const warnings = lines.filter((l) => /warning/.test(l) && !/error/.test(l));

  if (errors.length > 0) {
    step.findings.push({
      severity: "error",
      message: `${errors.length} TypeScript ${plural(errors.length, "error")}`,
      details: errors.slice(0, 30).join("\n"),
    });
    step.errorCount = errors.length;
  }

  if (warnings.length > 0) {
    step.findings.push({
      severity: "warn",
      message: `${warnings.length} TypeScript ${plural(warnings.length, "warning")}`,
      details: warnings.slice(0, 15).join("\n"),
    });
    step.warningCount = warnings.length;
  }

  const missing = lines.filter((l) => l.includes("Cannot find module") || l.includes("is not a module"));
  if (missing.length > 0) {
    step.findings.push({
      severity: "error",
      message: `${missing.length} missing ${plural(missing.length, "import")} — likely broken`,
      details: missing.slice(0, 10).join("\n"),
    });
  }

  const types = lines.filter((l) => l.includes("Type '") && l.includes("is not assignable"));
  if (types.length > 0) {
    step.findings.push({
      severity: "warn",
      message: `${types.length} type ${plural(types.length, "mismatch")}`,
      details: types.slice(0, 10).join("\n"),
    });
  }

  return step;
}

// ============================================================
// CHECK: ESLint
// ============================================================

function checkLint() {
  const step = { name: "ESLint Check", severity: "warn", findings: [] };

  const result = run("npx eslint . --format json 2>&1", { timeout: 180000 });

  if (result.exitCode === 0) {
    step.status = "pass";
    step.findings.push({ severity: "success", message: "No lint errors" });
    return step;
  }

  step.status = "fail";

  try {
    const data = JSON.parse(result.stdout);
    let errs = 0, warns = 0;
    for (const f of data) { errs += f.errorCount || 0; warns += f.warningCount || 0; }

    if (errs > 0) {
      step.findings.push({
        severity: "error",
        message: `${errs} lint ${plural(errs, "error")}`,
        details: data.filter((f) => f.errorCount > 0).slice(0, 10).map((f) =>
          `  ${relative(ROOT, f.filePath)}\n` + f.messages.filter((m) => m.severity === 2).slice(0, 5).map((m) =>
            `    ${m.line}:${m.column}  ${m.message} (${m.ruleId})`).join("\n")
        ).filter(Boolean).join("\n"),
      });
      step.errorCount = errs;
    }
    if (warns > 0) {
      step.findings.push({
        severity: "warn",
        message: `${warns} lint ${plural(warns, "warning")}`,
        details: data.filter((f) => f.warningCount > 0).slice(0, 5).map((f) =>
          `  ${relative(ROOT, f.filePath)}\n` + f.messages.filter((m) => m.severity === 1).slice(0, 5).map((m) =>
            `    ${m.line}:${m.column}  ${m.message} (${m.ruleId})`).join("\n")
        ).filter(Boolean).join("\n"),
      });
      step.warningCount = warns;
    }
  } catch {
    const lines = result.stdout.split("\n").filter(Boolean);
    const errs = lines.filter((l) => l.includes("error")).length;
    const warns = lines.filter((l) => l.includes("warning")).length;
    if (errs > 0) step.findings.push({ severity: "error", message: `${errs} lint errors`, details: lines.slice(0, 20).join("\n") });
    if (warns > 0) step.findings.push({ severity: "warn", message: `${warns} lint warnings` });
  }

  return step;
}

// ============================================================
// CHECK: Tests
// ============================================================

function findMatchingTests(changedFiles) {
  const cats = getFileCategories(changedFiles);
  if (cats.tests.length > 0) return cats.tests;

  const bases = new Set([...cats.convex, ...cats.src].map((f) => basename(f).replace(/\.(ts|tsx|js|jsx)$/, "")));
  if (bases.size === 0) return [];

  const all = run('git ls-files "**/*.test.*" "**/*.spec.*" "**/__tests__/*" 2>nul');
  return (all.stdout || "").split("\n").filter(Boolean).filter((f) => {
    const b = basename(f).replace(/\.(test|spec)\.(ts|tsx|js|jsx)$/, "");
    return bases.has(b);
  });
}

function checkTests(changedFiles) {
  const step = { name: "Test Suite", severity: "error", findings: [] };

  const tests = findMatchingTests(changedFiles);
  if (tests.length === 0) { step.status = "skip"; return step; }

  const filter = tests.map((f) => f.replace(/\\/g, "/")).join(" ");
  const result = run(`npx vitest run ${filter} --reporter=verbose 2>&1`, { timeout: 120000 });
  const output = result.stdout + "\n" + result.stderr;

  const pass = output.match(/(\d+)\s+passed/);
  const fail = output.match(/(\d+)\s+failed/);
  step.passed = pass ? parseInt(pass[1]) : 0;
  step.failed = fail ? parseInt(fail[1]) : 0;
  const tot = output.match(/Tests\s+(\d+)/);
  step.total = tot ? parseInt(tot[1]) : 0;

  if (step.failed > 0) {
    step.status = "fail";
    step.findings.push({
      severity: "error",
      message: `${step.failed}/${step.total} tests failed`,
      details: output.split("\n").filter((l) => l.includes("FAIL") || l.includes("×") || l.includes("●")).slice(0, 20).join("\n"),
    });
  } else if (step.total > 0) {
    step.status = "pass";
    step.findings.push({ severity: "success", message: `All ${step.total} relevant tests passed` });
  } else {
    step.status = "skip";
  }

  return step;
}

function checkAllTests() {
  const step = { name: "Full Test Suite", severity: "error", findings: [] };

  const result = run("npx vitest run --reporter=verbose 2>&1", { timeout: 300000 });
  const output = result.stdout + "\n" + result.stderr;

  const pass = output.match(/(\d+)\s+passed/);
  const fail = output.match(/(\d+)\s+failed/);
  step.passed = pass ? parseInt(pass[1]) : 0;
  step.failed = fail ? parseInt(fail[1]) : 0;
  const tot = output.match(/Tests\s+(\d+)/);
  step.total = tot ? parseInt(tot[1]) : 0;

  if (step.failed > 0) {
    step.status = "fail";
    step.findings.push({
      severity: "error",
      message: `${step.failed}/${step.total} tests failed`,
      details: output.split("\n").filter((l) => l.includes("FAIL") || l.includes("×") || l.includes("●")).slice(0, 30).join("\n"),
    });
  } else if (step.total > 0) {
    step.status = "pass";
    step.findings.push({ severity: "success", message: `All ${step.total} tests passed` });
  } else {
    step.status = "skip";
    step.findings.push({ severity: "warn", message: "No tests found" });
  }

  return step;
}

// ============================================================
// CHECK: Security Scan
// ============================================================

function securityScan(changedFiles) {
  const step = { name: "Security Scan", severity: "error", findings: [] };
  const cats = getFileCategories(changedFiles);
  const scanFiles = FULL_SCAN
    ? run('git ls-files "*.ts" "*.tsx" "*.js" "*.jsx" "*.mjs" 2>nul').stdout.split("\n").filter(Boolean)
    : [...cats.convex, ...cats.src];

  if (scanFiles.length === 0 && !FULL_SCAN) { step.status = "skip"; return step; }

  // --- 1. Hardcoded secrets ---
  const secretPatterns = [
    [/sk-[a-zA-Z0-9]{20,45}/g, "OpenAI/Anthropic API Key"],
    [/ghp_[a-zA-Z0-9]{36,40}/g, "GitHub PAT"],
    [/gho_[a-zA-Z0-9]{36,40}/g, "GitHub OAuth"],
    [/ghu_[a-zA-Z0-9]{36,40}/g, "GitHub User Token"],
    [/xox[bpsa]-[a-zA-Z0-9-]{24,}/g, "Slack Token"],
    [/AIza[0-9A-Za-z_-]{35}/g, "Google API Key"],
    [/-----BEGIN (RSA |EC )?PRIVATE KEY-----/g, "Private Key"],
    [/SG\.[a-zA-Z0-9_-]{22,}\.[a-zA-Z0-9_-]{43,}/g, "SendGrid Key"],
    [/pk_live_[a-zA-Z0-9]{24,}/g, "Stripe Live Key"],
    [/sk_live_[a-zA-Z0-9]{24,}/g, "Stripe Live Secret"],
    [/resend_[a-zA-Z0-9]{20,}/g, "Resend Key"],
  ];

  const secrets = [];
  for (const file of scanFiles) {
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp) || statSync(fp).size > 500000) continue;
      const c = readFileSync(fp, "utf-8");
      for (const [pat, label] of secretPatterns) {
        for (const m of c.matchAll(pat)) {
          secrets.push({ file, label, line: getContextLine(c, m.index) });
        }
      }
    } catch {}
  }
  if (secrets.length > 0) {
    step.status = "fail";
    step.findings.push({
      severity: "error",
      message: `${secrets.length} hardcoded secret${secrets.length > 1 ? "s" : ""} detected`,
      details: secrets.map((s) => `  ${s.file}:${s.line}  ${s.label}`).join("\n"),
    });
  }

  // --- 2. Missing auth guards on convex mutations ---
  const convexFiles = FULL_SCAN
    ? run('git ls-files "convex/**/*.ts" 2>nul').stdout.split("\n").filter((f) => !f.includes("_generated") && !f.includes("migrations"))
    : cats.convex;

  const authFns = ["requireStaff", "requireAuth", "requirePortalClient"];
  for (const file of convexFiles) {
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp)) continue;
      const c = readFileSync(fp, "utf-8");
      const matches = c.match(/export\s+(const|function)\s+(\w+)\s*=\s*mutation\s*\(/g);
      if (!matches) continue;

      for (const ml of matches) {
        const name = ml.match(/export\s+(const|function)\s+(\w+)/)?.[2];
        if (!name || name.includes("Internal") || name.startsWith("_")) continue;

        const start = c.indexOf(`= mutation({`, c.indexOf(ml));
        if (start === -1) continue;
        const chunk = c.slice(start, start + 2000);

        if (!authFns.some((fn) => chunk.includes(fn))) {
          step.findings.push({
            severity: "warn",
            message: `Mutation "${name}" in ${file} may be missing auth guard`,
            details: "Add requireStaff(ctx) or requireAuth(ctx) at the handler start",
          });
        }
      }
    } catch {}
  }

  // --- 3. XSS vectors ---
  const xss = [
    [/dangerouslySetInnerHTML/g, "dangerouslySetInnerHTML", "warn"],
    [/\.innerHTML\s*=/g, "innerHTML assignment", "error"],
    [/eval\s*\(/g, "eval() usage", "error"],
    [/new\s+Function\s*\(/g, "new Function()", "error"],
    [/document\.write\s*\(/g, "document.write()", "error"],
  ];
  for (const file of scanFiles) {
    if (/\.(test|spec)\./.test(file)) continue;
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp) || statSync(fp).size > 500000) continue;
      const c = readFileSync(fp, "utf-8");
      for (const [pat, label, sev] of xss) {
        const m = c.match(pat);
        if (m) step.findings.push({ severity: sev, message: `XSS: ${label} in ${file} (${m.length}x)` });
      }
    } catch {}
  }

  // --- 4. console.log in production code ---
  for (const file of scanFiles) {
    if (/__tests__|\.(test|spec)\.|setupTests/.test(file)) continue;
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp) || statSync(fp).size > 500000) continue;
      const c = readFileSync(fp, "utf-8");
      const matches = c.match(/console\.log\s*\(/g);
      if (matches) {
        const lines = c.split("\n").map((l, i) => l.includes("console.log(") ? i + 1 : -1).filter((n) => n > 0);
        step.findings.push({
          severity: "warn",
          message: `console.log() in production: ${file}`,
          details: `Line${lines.length > 1 ? "s" : ""} ${lines.join(", ")}`,
        });
      }
    } catch {}
  }

  // --- 5. TODO/FIXME/HACK markers ---
  const markers = [
    [/FIXME/g, "FIXME", "warn"],
    [/HACK/g, "HACK", "warn"],
    [/TODO/g, "TODO", "info"],
  ];
  for (const file of scanFiles) {
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp) || statSync(fp).size > 500000) continue;
      const c = readFileSync(fp, "utf-8");
      const lines = c.split("\n");
      for (const [pat, label, sev] of markers) {
        for (let i = 0; i < lines.length; i++) {
          if ((lines[i].includes("//") || lines[i].includes("/*") || lines[i].includes("*")) && pat.test(lines[i])) {
            pat.lastIndex = 0;
            step.findings.push({ severity: sev, message: `${label} in ${file}:${i + 1}`, details: lines[i].trim() });
          }
        }
      }
    } catch {}
  }

  // --- 6. Env file protection violation ---
  if (cats.env.length > 0) {
    step.findings.push({
      severity: "error",
      message: `Protected .env file${cats.env.length > 1 ? "s" : ""} changed: ${cats.env.join(", ")}`,
      details: "AGENTS.md prohibits modifying existing env variables. Review carefully.",
    });
  }

  // --- 7. Missing ownership checks in convex queries ---
  const queryFiles = FULL_SCAN
    ? run('git ls-files "convex/**/*.ts" 2>nul').stdout.split("\n").filter((f) => !f.includes("_generated") && !f.includes("migrations") && !f.includes("lib/") && !f.includes("email/templates"))
    : cats.convex;

  for (const file of queryFiles) {
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp)) continue;
      const c = readFileSync(fp, "utf-8");
      const qs = c.match(/export\s+(const|function)\s+\w+\s*=\s*query\s*\(/g);
      if (!qs) continue;

      for (const ql of qs) {
        const name = ql.match(/export\s+(const|function)\s+(\w+)/)?.[2];
        if (!name || name.startsWith("list") || name.startsWith("getAll")) continue;

        const start = c.indexOf(`= query({`, c.indexOf(ql));
        if (start === -1) continue;
        const chunk = c.slice(start, start + 2000);

        if (/v\.id\(/.test(chunk) && !chunk.includes("userId") && !chunk.includes("ownerId")) {
          step.findings.push({
            severity: "warn",
            message: `Query "${name}" in ${file} accepts ID but may lack ownership check`,
            details: "Filter by userId or call requireStaff(ctx)",
          });
        }
      }
    } catch {}
  }

  if (step.findings.length === 0) {
    step.status = "pass";
    step.findings.push({ severity: "success", message: "No security issues detected" });
  } else if (!step.status) {
    step.status = "fail";
  }

  return step;
}

// ============================================================
// CHECK: Code Quality
// ============================================================

function checkCodeQuality(changedFiles) {
  const step = { name: "Code Quality", severity: "info", findings: [] };
  const cats = getFileCategories(changedFiles);
  const scanFiles = FULL_SCAN
    ? run('git ls-files "*.ts" "*.tsx" 2>nul').stdout.split("\n").filter(Boolean)
    : [...cats.src, ...cats.convex];

  for (const file of scanFiles) {
    try {
      const fp = resolve(ROOT, file);
      if (!existsSync(fp)) continue;
      const st = statSync(fp);
      if (st.size > 500000 || st.size === 0) continue;

      const c = readFileSync(fp, "utf-8");
      const lines = c.split("\n");
      const n = lines.length;

      if (n > 500) step.findings.push({ severity: "warn", message: `Large file: ${file} (${n} lines)`, details: "Split into smaller modules" });

      const maxIndent = Math.max(...lines.map((l) => (l.match(/^(\s+)/) || [""])[1].length));
      if (maxIndent > 32) step.findings.push({ severity: "warn", message: `Deep nesting in ${file} (indent ${maxIndent})`, details: "Extract deeply nested logic" });

      if (n > 100 && n < 500) {
        const strs = {};
        (c.match(/"([^"]{10,})"/g) || []).forEach((s) => { strs[s] = (strs[s] || 0) + 1; });
        for (const [s, cnt] of Object.entries(strs).filter(([, cnt]) => cnt > 3).slice(0, 3)) {
          step.findings.push({ severity: "info", message: `Repeated string (${cnt}x) in ${file}: "${s.slice(0, 50)}"`, details: "Extract to constant" });
        }
      }

      const anyCount = (c.match(/: any/g) || []).length;
      if (anyCount > 5) step.findings.push({ severity: "info", message: `Excessive 'any' types in ${file} (${anyCount})`, details: "Add proper type definitions" });
    } catch {}
  }

  if (step.findings.length === 0) step.findings.push({ severity: "success", message: "Code quality looks good" });
  step.status = "pass";
  return step;
}

// ============================================================
// CHECK: Convex Backend Health
// ============================================================

function checkConvexBackend() {
  const step = { name: "Convex Backend Health", severity: "warn", findings: [] };

  if (!existsSync(resolve(ROOT, "convex", "schema.ts"))) {
    step.findings.push({ severity: "error", message: "schema.ts not found" });
  } else {
    const sc = readFileSync(resolve(ROOT, "convex", "schema.ts"), "utf-8");
    step.tableCount = (sc.match(/defineTable/g) || []).length;
    step.findings.push({ severity: "success", message: `Schema: ${step.tableCount} tables` });

    for (const gf of ["api.d.ts", "dataModel.d.ts", "server.d.ts"]) {
      if (!existsSync(resolve(ROOT, "convex", "_generated", gf))) {
        step.findings.push({ severity: "error", message: `Missing generated: convex/_generated/${gf} — run 'npx convex codegen'` });
      }
    }
  }

  if (!existsSync(resolve(ROOT, "convex", "auth.config.ts"))) {
    step.findings.push({ severity: "warn", message: "auth.config.ts not found" });
  }

  if (existsSync(resolve(ROOT, "convex", "crons.ts"))) {
    const cronCount = (readFileSync(resolve(ROOT, "convex", "crons.ts"), "utf-8").match(/crons\.(cron|daily|interval|hourly|weekly|monthly)\(/g) || []).length;
    step.cronCount = cronCount;
    step.findings.push({ severity: "success", message: `${cronCount} cron jobs configured` });
  }

  if (step.findings.length === 0) step.findings.push({ severity: "success", message: "Backend structure healthy" });
  step.status = "pass";
  return step;
}

// ============================================================
// REPORT GENERATION
// ============================================================

function generateReport(steps, changedFiles) {
  const errs = steps.reduce((s, st) => s + st.findings.filter((f) => f.severity === "error").length, 0);
  const warns = steps.reduce((s, st) => s + st.findings.filter((f) => f.severity === "warn").length, 0);
  const infos = steps.reduce((s, st) => s + st.findings.filter((f) => f.severity === "info").length, 0);
  const totalDuration = elapsed();

  if (OUTPUT_FORMAT === "json") {
    const report = {
      timestamp: new Date().toISOString(), duration: totalDuration + "s",
      branch: steps[0]?.branch || "unknown", commit: steps[0]?.currentCommit || "unknown",
      fullScan: FULL_SCAN, focus: FOCUS, changedFiles: changedFiles.length,
      summary: { errors: errs, warnings: warns, info: infos },
      steps,
    };
    console.log(JSON.stringify(report, null, 2));
    return report;
  }

  if (OUTPUT_FORMAT === "markdown") {
    const md = [];
    md.push("# LegalFlow Health Check Report", "", `**Date:** ${new Date().toLocaleString()}`, `**Duration:** ${totalDuration}s`, `**Branch:** ${steps[0]?.branch || "unknown"}`, `**Mode:** ${FULL_SCAN ? "Full Scan" : "Incremental"}`, `**Changes:** ${changedFiles.length} files`, "", "## Summary", "", "| Severity | Count |", "|----------|-------|", `| 🔴 Errors | ${errs} |`, `| 🟡 Warnings | ${warns} |`, `| 🔵 Info | ${infos} |`, "");

    for (const st of steps) {
      const icon = st.status === "pass" ? "✅" : st.status === "fail" ? "❌" : "⏭️";
      md.push(`## ${icon} ${st.name}`, "");
      for (const f of st.findings) {
        const fi = f.severity === "error" ? "🔴" : f.severity === "warn" ? "🟡" : f.severity === "success" ? "✅" : "🔵";
        md.push(`- ${fi} **${f.severity.toUpperCase()}**: ${f.message}`);
        if (f.details) md.push("  ```\n  " + f.details.split("\n").slice(0, 5).join("\n  ") + "\n  ```");
      }
      md.push("");
    }

    const reportPath = resolve(ROOT, "tmp", `health-report-${Date.now()}.md`);
    writeFileSync(reportPath, md.join("\n"), "utf-8");
    console.log(md.join("\n"));
    console.log(`\nReport saved: ${reportPath}`);
    return;
  }

  // Pretty output
  if (!OUTPUT_QUIET) {
    const sep = "=".repeat(66);
    console.log(`\n${cyan("  LegalFlow Autonomous Health Check")} ${bold("v1.0")}`);
    console.log(sep);
    console.log(`  ${bold("Branch:")} ${steps[0]?.branch || "?"}   ${bold("Mode:")} ${FULL_SCAN ? "Full" : "Incremental"}   ${bold("Files:")} ${changedFiles.length}   ${bold("Time:")} ${totalDuration}s`);
    console.log(sep);

    for (const st of steps) {
      const status = st.status === "pass" ? green("PASS") : st.status === "fail" ? red("FAIL") : yellow("SKIP");
      console.log(`\n  ${bold(st.name)} ${status}`);

      const groups = { error: [], warn: [], success: [], info: [] };
      for (const f of st.findings) { if (groups[f.severity]) groups[f.severity].push(f); }

      for (const sev of ["error", "warn", "success", "info"]) {
        const col = sev === "error" ? red : sev === "warn" ? yellow : sev === "success" ? green : blue;
        for (const f of groups[sev]) {
          console.log(`    ${col(sev === "error" ? "✖" : sev === "warn" ? "⚠" : sev === "success" ? "✔" : "ℹ")} ${f.message}`);
          if (f.details) {
            for (const dl of f.details.split("\n").slice(0, 6)) console.log(`      ${dim(dl)}`);
          }
        }
      }
    }

    console.log(`\n${sep}`);
    console.log(`  ${bold("SUMMARY")}`);
    console.log(`    ${red(`✖ ${errs} errors`)}`);
    console.log(`    ${yellow(`⚠ ${warns} warnings`)}`);
    console.log(`    ${blue(`ℹ ${infos} info`)}`);
    console.log(`${sep}\n`);
  }

  return { summary: { errors: errs, warnings: warns, info: infos } };
}

// ============================================================
// MAIN
// ============================================================

function main() {
  if (!existsSync(resolve(ROOT, ".git"))) {
    console.error("Not a git repository. Run from project root.");
    process.exit(1);
  }

  const state = loadState();
  const changedFiles = getChangedFiles();
  const steps = [];

  // Phase 1: Git
  const t1 = Date.now();
  steps.push(checkGitChanges());
  steps[0].duration = ((Date.now() - t1) / 1000).toFixed(1);
  logResult({ ...steps[0], duration: steps[0].duration });

  // Phase 2: TypeScript
  if (!SKIP_TS) {
    const t2 = Date.now();
    steps.push(checkTypeScript());
    steps[steps.length - 1].duration = ((Date.now() - t2) / 1000).toFixed(1);
    if (!OUTPUT_QUIET && !OUTPUT_JSON) process.stderr.write(`  ${dim("→")} TypeScript... ${dim(`(${steps[steps.length - 1].duration}s)`)} ${steps[steps.length - 1].status === "pass" ? green("PASS") : red("FAIL")}\n`);
    logResult(steps[steps.length - 1]);
  }

  // Phase 3: ESLint
  if (!SKIP_LINT) {
    const t3 = Date.now();
    steps.push(checkLint());
    steps[steps.length - 1].duration = ((Date.now() - t3) / 1000).toFixed(1);
    if (!OUTPUT_QUIET && !OUTPUT_JSON) process.stderr.write(`  ${dim("→")} ESLint... ${dim(`(${steps[steps.length - 1].duration}s)`)} ${steps[steps.length - 1].status === "pass" ? green("PASS") : red("FAIL")}\n`);
    logResult(steps[steps.length - 1]);
  }

  // Phase 4: Tests
  if (!SKIP_TESTS) {
    const t4 = Date.now();
    if (FULL_SCAN) { steps.push(checkAllTests()); }
    else { steps.push(checkTests(changedFiles)); }
    steps[steps.length - 1].duration = ((Date.now() - t4) / 1000).toFixed(1);
    if (!OUTPUT_QUIET && !OUTPUT_JSON) {
      const st = steps[steps.length - 1];
      process.stderr.write(`  ${dim("→")} Tests... ${dim(`(${st.duration}s)`)} ${st.status === "pass" ? green("PASS") : st.status === "fail" ? red("FAIL") : yellow("SKIP")}\n`);
    }
    logResult(steps[steps.length - 1]);
  }

  // Phase 5: Security
  const t5 = Date.now();
  steps.push(securityScan(changedFiles));
  steps[steps.length - 1].duration = ((Date.now() - t5) / 1000).toFixed(1);
  if (!OUTPUT_QUIET && !OUTPUT_JSON) process.stderr.write(`  ${dim("→")} Security... ${dim(`(${steps[steps.length - 1].duration}s)`)} ${steps[steps.length - 1].status === "pass" ? green("PASS") : steps[steps.length - 1].status === "fail" ? red("FAIL") : yellow("SKIP")}\n`);
  logResult(steps[steps.length - 1]);

  // Phase 6: Code Quality
  const t6 = Date.now();
  steps.push(checkCodeQuality(changedFiles));
  steps[steps.length - 1].duration = ((Date.now() - t6) / 1000).toFixed(1);
  if (!OUTPUT_QUIET && !OUTPUT_JSON) process.stderr.write(`  ${dim("→")} Code Quality... ${dim(`(${steps[steps.length - 1].duration}s)`)} ${green("DONE")}\n`);
  logResult(steps[steps.length - 1]);

  // Phase 7: Convex Health
  if (changedFiles.some((f) => f.startsWith("convex/")) || FULL_SCAN) {
    const t7 = Date.now();
    steps.push(checkConvexBackend());
    steps[steps.length - 1].duration = ((Date.now() - t7) / 1000).toFixed(1);
    logResult(steps[steps.length - 1]);
  }

  // Persist state
  saveState({
    lastCommitHash: steps[0]?.currentCommit || state.lastCommitHash,
    lastScan: Date.now(),
    lastFullScan: FULL_SCAN ? Date.now() : state.lastFullScan,
    findingsCount: steps.reduce((s, st) => s + st.findings.length, 0),
  });

  // Generate report
  const report = generateReport(steps, changedFiles);

  // CI exit code
  if (CI_MODE && report?.summary?.errors > 0) process.exit(1);

  // Watch mode
  if (WATCH_MODE) {
    console.log(dim("\n  Watching src/ and convex/ for changes... (Ctrl+C to stop)\n"));
    const dirs = ["src", "convex"].filter((d) => existsSync(resolve(ROOT, d)));
    const ws = dirs.map((d) =>
      watch(resolve(ROOT, d), { recursive: true }, (ev, fn) => {
        if (fn && !fn.includes("node_modules") && !fn.startsWith(".") && /\.(ts|tsx|js|jsx|mjs)$/.test(fn)) {
          console.log(cyan(`\n  Change: ${fn} (${ev})\n`));
          main().catch(console.error);
        }
      })
    );
    process.on("SIGINT", () => { ws.forEach((w) => w.close()); process.exit(0); });
  }
}

try { main(); } catch (err) { console.error("Health check failed:", err); process.exit(1); }
