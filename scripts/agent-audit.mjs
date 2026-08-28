#!/usr/bin/env node
/**
 * LegalFlow Agent Audit
 *
 * Autonomous scanner for broken functionality, security issues, and
 * agent-actionable findings. Outputs structured JSON for AI agents.
 *
 * Usage:
 *   node scripts/agent-audit.mjs                 # Incremental (changed files)
 *   node scripts/agent-audit.mjs --full          # Full codebase
 *   node scripts/agent-audit.mjs --ci            # Exit 1 on critical/high errors
 *   node scripts/agent-audit.mjs --skip-build      # Skip Vite build (faster)
 *   node scripts/agent-audit.mjs --skip-tests      # Skip Vitest
 *   node scripts/agent-audit.mjs --output=markdown # Also print markdown summary
 */

import { execSync } from "child_process";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
} from "fs";
import { resolve, relative, join } from "path";

const ROOT = resolve(import.meta.dirname, "..");
const REPORT_DIR = resolve(ROOT, "tmp");
const REPORT_JSON = resolve(REPORT_DIR, "agent-audit-report.json");
const REPORT_MD = resolve(REPORT_DIR, "agent-audit-report.md");

const args = process.argv.slice(2);
const FULL_SCAN = args.includes("--full");
const CI_MODE = args.includes("--ci");
const SKIP_BUILD = args.includes("--skip-build");
const SKIP_TESTS = args.includes("--skip-tests");
const OUTPUT_MARKDOWN = args.includes("--output=markdown");

const START = Date.now();
const findings = [];

// ============================================================
// HELPERS
// ============================================================

function run(cmd, timeoutMs = 300_000) {
  try {
    const out = execSync(cmd, {
      cwd: ROOT,
      encoding: "utf-8",
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
      timeout: timeoutMs,
      shell: true,
    });
    return { ok: true, stdout: (out || "").trim(), stderr: "", code: 0 };
  } catch (e) {
    return {
      ok: false,
      stdout: (e.stdout || "").toString().trim(),
      stderr: (e.stderr || "").toString().trim(),
      code: e.status ?? 1,
    };
  }
}

function addFinding({
  id,
  severity,
  category,
  file,
  line,
  message,
  fixHint,
  agentAction,
  evidence,
}) {
  findings.push({
    id,
    severity,
    category,
    file: file ? relative(ROOT, file).replace(/\\/g, "/") : undefined,
    line,
    message,
    fixHint,
    agentAction,
    evidence,
  });
}

function readText(filePath) {
  try {
    if (!existsSync(filePath)) return null;
    if (statSync(filePath).size > 800_000) return null;
    return readFileSync(filePath, "utf-8");
  } catch {
    return null;
  }
}

function getChangedFiles() {
  if (FULL_SCAN) {
    const res = run('git ls-files "src/**" "convex/**" "*.json"');
    return (res.stdout || "").split("\n").filter(Boolean);
  }

  const staged = run("git diff --cached --name-only");
  const working = run("git diff --name-only");
  const branch = run("git rev-parse --abbrev-ref HEAD").stdout;
  let branchDiff = { stdout: "" };
  if (branch && branch !== "main" && branch !== "master") {
    branchDiff = run("git diff --name-only main...HEAD 2>nul || git diff --name-only master...HEAD 2>nul");
  }

  return [
    ...new Set(
      [staged.stdout, working.stdout, branchDiff.stdout]
        .join("\n")
        .split("\n")
        .filter(Boolean),
    ),
  ];
}

function walkDir(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "_generated" || entry.name === "dist") continue;
      walkDir(full, exts, out);
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

function lineNumber(content, index) {
  return content.slice(0, index).split("\n").length;
}

function listSourceFiles(changedFiles) {
  if (FULL_SCAN) {
    return {
      convex: walkDir(resolve(ROOT, "convex"), [".ts"]).filter((f) => !f.includes("_generated")),
      src: walkDir(resolve(ROOT, "src"), [".ts", ".tsx"]),
    };
  }
  const convex = changedFiles
    .filter((f) => f.startsWith("convex/") && f.endsWith(".ts"))
    .map((f) => resolve(ROOT, f));
  const src = changedFiles
    .filter((f) => f.startsWith("src/") && (f.endsWith(".ts") || f.endsWith(".tsx")))
    .map((f) => resolve(ROOT, f));
  return { convex, src };
}

// ============================================================
// AUTOMATED CHECKS
// ============================================================

function checkTypeScript() {
  const res = run("bunx tsc --noEmit 2>&1", 180_000);
  if (res.ok) {
    addFinding({
      id: "BUILD-TS",
      severity: "info",
      category: "build",
      message: "TypeScript check passed",
      fixHint: "No action needed",
      agentAction: "none",
    });
    return;
  }

  const errors = res.stdout.split("\n").filter((l) => /error TS\d+/.test(l));
  addFinding({
    id: "BUILD-TS",
    severity: "critical",
    category: "build",
    message: `TypeScript failed with ${errors.length} error(s)`,
    fixHint: "Fix type errors before shipping; run `bunx tsc --noEmit`",
    agentAction: "fix_typescript_errors",
    evidence: errors.slice(0, 25).join("\n"),
  });
}

function checkBuild() {
  if (SKIP_BUILD) return;
  const res = run("bun run build 2>&1", 600_000);
  if (res.ok) {
    addFinding({
      id: "BUILD-VITE",
      severity: "info",
      category: "build",
      message: "Production build passed",
      fixHint: "No action needed",
      agentAction: "none",
    });
    return;
  }

  const output = `${res.stdout}\n${res.stderr}`;
  addFinding({
    id: "BUILD-VITE",
    severity: "critical",
    category: "build",
    message: "Production build failed (broken imports or compile errors)",
    fixHint: "Run `bun run build` and fix missing modules or syntax errors",
    agentAction: "fix_build_errors",
    evidence: output.split("\n").slice(-40).join("\n"),
  });
}

function checkTests() {
  if (SKIP_TESTS) return;
  const res = run("bun run test:run 2>&1", 600_000);
  const output = `${res.stdout}\n${res.stderr}`;
  const failed = output.match(/(\d+)\s+failed/i);
  const passed = output.match(/(\d+)\s+passed/i);

  if (res.ok && !failed) {
    addFinding({
      id: "TEST-SUITE",
      severity: "info",
      category: "test",
      message: `All tests passed (${passed?.[1] ?? "?"} tests)`,
      fixHint: "No action needed",
      agentAction: "none",
    });
    return;
  }

  const failLines = output.split("\n").filter((l) => /FAIL|AssertionError|×|Timeout calling/.test(l));
  addFinding({
    id: "TEST-SUITE",
    severity: failed ? "high" : "medium",
    category: "test",
    message: `Test suite issues detected (${failed?.[1] ?? "?"} failed)`,
    fixHint: "Run `bun run test:run` and fix failing tests or worker timeouts",
    agentAction: "fix_failing_tests",
    evidence: failLines.slice(0, 30).join("\n"),
  });
}

// ============================================================
// API CROSS-REFERENCE
// ============================================================

function parseConvexApiSurface() {
  const apiPath = resolve(ROOT, "convex/_generated/api.d.ts");
  const content = readText(apiPath);
  const validPaths = new Set();

  if (content) {
    // import type * as ai_insights from "../ai/insights.js";
    for (const match of content.matchAll(
      /import type \* as (\w+) from "\.\.\/(.+)\.js";/g,
    )) {
      const importPath = match[2]; // e.g. ai/insights, invoices, email/actions
      const apiPathKey = importPath.replace(/\//g, ".");
      validPaths.add(apiPathKey);

      // Also register exported function names for deeper validation
      const modFile = resolve(ROOT, "convex", `${importPath}.ts`);
      const src = readText(modFile);
      if (src) {
        for (const fn of src.matchAll(
          /export const (\w+) = (?:mutation|query|action|internalMutation|internalQuery|internalAction)\(/g,
        )) {
          validPaths.add(`${apiPathKey}.${fn[1]}`);
        }
      }
    }
  }

  return { validPaths };
}

function checkApiReferences(srcFiles, apiSurface) {
  // Convex calls only — exclude URLs like https://api.ipify.org
  const apiCallRegex = /(?<![/:.\w])api\.((?:[a-z][a-zA-Z0-9_]*\.)+[a-z][a-zA-Z0-9_]*)/g;
  const tldSegments = new Set(["com", "org", "net", "io", "dev", "co", "app"]);

  for (const file of srcFiles) {
    const content = readText(file);
    if (!content) continue;

    for (const match of content.matchAll(apiCallRegex)) {
      const fullPath = match[1];
      const segments = fullPath.split(".");
      if (segments.some((s) => tldSegments.has(s.toLowerCase()))) continue;

      const fn = segments.at(-1);
      const modulePath = segments.slice(0, -1).join(".");
      const qualified = `${modulePath}.${fn}`;

      if (!apiSurface.validPaths.has(qualified) && !apiSurface.validPaths.has(modulePath)) {
        addFinding({
          id: "API-MODULE",
          severity: "critical",
          category: "api",
          file,
          line: lineNumber(content, match.index),
          message: `Unknown Convex API reference: api.${fullPath}`,
          fixHint: "Verify function exists in convex/ and regenerate types with `bunx convex dev`",
          agentAction: "fix_convex_api_reference",
          evidence: `api.${fullPath}`,
        });
      }
    }
  }
}

// ============================================================
// SECURITY RULES
// ============================================================

const SECRET_PATTERNS = [
  { re: /ghp_[a-zA-Z0-9]{20,}/g, label: "GitHub PAT" },
  { re: /sk_live_[a-zA-Z0-9]{20,}/g, label: "Stripe live secret" },
  { re: /pk_live_[a-zA-Z0-9]{20,}/g, label: "Stripe live key" },
  { re: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g, label: "Private key" },
  { re: /re_[a-zA-Z0-9]{20,}/g, label: "Resend API key" },
  { re: /dev:confident-ibis-262\|[A-Za-z0-9+/=]+/g, label: "Convex deploy key" },
];

function checkSecrets(files) {
  const skipPatterns = [
    /\.md$/i,
    /\.cursorrules$/i,
    /AGENTS\.md$/i,
    /CLAUDE\.md$/i,
    /agent-audit/,
    /health-check/,
  ];

  for (const file of files) {
    if (skipPatterns.some((p) => p.test(file))) continue;
    if (file.includes(".env")) continue;
    const content = readText(file);
    if (!content) continue;

    for (const { re, label } of SECRET_PATTERNS) {
      re.lastIndex = 0;
      for (const match of content.matchAll(re)) {
        addFinding({
          id: "SEC-SECRET",
          severity: "critical",
          category: "security",
          file,
          line: lineNumber(content, match.index),
          message: `Possible hardcoded secret (${label})`,
          fixHint: "Move to environment variables; never commit secrets",
          agentAction: "remove_hardcoded_secret",
          evidence: `${label} at line ${lineNumber(content, match.index)}`,
        });
      }
    }
  }
}

function checkDangerousCode(files) {
  const rules = [
    { re: /\beval\s*\(/g, id: "SEC-EVAL", label: "eval()" },
    { re: /new\s+Function\s*\(/g, id: "SEC-FUNCTION", label: "new Function()" },
    { re: /\.innerHTML\s*=/g, id: "SEC-INNERHTML", label: "innerHTML assignment" },
    { re: /dangerouslySetInnerHTML/g, id: "SEC-DANGEROUS-HTML", label: "dangerouslySetInnerHTML" },
  ];

  for (const file of files) {
    if (file.includes("__tests__") || file.includes(".test.")) continue;
    const content = readText(file);
    if (!content) continue;

    for (const rule of rules) {
      rule.re.lastIndex = 0;
      const match = rule.re.exec(content);
      if (match) {
        addFinding({
          id: rule.id,
          severity: rule.id === "SEC-DANGEROUS-HTML" ? "medium" : "high",
          category: "security",
          file,
          line: lineNumber(content, match.index),
          message: `Dangerous pattern: ${rule.label}`,
          fixHint: "Avoid dynamic code execution; sanitize HTML with DOMPurify",
          agentAction: "harden_xss_surface",
          evidence: content.split("\n")[lineNumber(content, match.index) - 1]?.trim(),
        });
      }
    }
  }
}

function checkEnvFileChanges(changedFiles) {
  const envChanged = changedFiles.filter((f) => /^\.env/.test(f));
  for (const f of envChanged) {
    addFinding({
      id: "SEC-ENV",
      severity: "high",
      category: "security",
      file: resolve(ROOT, f),
      message: `Protected env file modified: ${f}`,
      fixHint: "AGENTS.md: never delete or change existing env values; append only",
      agentAction: "review_env_changes",
    });
  }
}

// ============================================================
// CONVEX AUTH & TENANCY RULES
// ============================================================

function extractExportedHandlers(content, kind) {
  const handlers = [];
  const regex = new RegExp(
    `export const (\\w+) = ${kind}\\(\\{[\\s\\S]*?handler:\\s*(?:async\\s*)?\\([^)]*\\)\\s*(?::[^=]+)?=>\\s*\\{`,
    "g",
  );
  for (const match of content.matchAll(regex)) {
    const name = match[1];
    const start = match.index;
    const bodyStart = content.indexOf("{", match.index + match[0].length - 1);
    let depth = 0;
    let end = bodyStart;
    for (let i = bodyStart; i < content.length; i++) {
      if (content[i] === "{") depth++;
      if (content[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    handlers.push({ name, body: content.slice(bodyStart, end + 1), index: start });
  }
  return handlers;
}

function checkConvexAuth(convexFiles) {
  const authFns = ["requireStaff", "requireAuth", "requirePortalClient"];

  for (const file of convexFiles) {
    if (file.includes("_generated") || file.includes("migrations")) continue;
    const content = readText(file);
    if (!content) continue;

    for (const mutation of extractExportedHandlers(content, "mutation")) {
      if (mutation.name.includes("Internal") || mutation.name.startsWith("_")) continue;
      const hasAuth = authFns.some((fn) => mutation.body.includes(fn));
      const hasStrictUserIdCheck =
        mutation.body.includes("getAuthUserId(ctx)") &&
        /if\s*\(\s*!userId\s*\)\s*throw/.test(mutation.body);
      const usesWeakAuth =
        mutation.body.includes("getUserIdentity()") && !mutation.body.includes("requireStaff");

      if (!hasAuth && !hasStrictUserIdCheck) {
        addFinding({
          id: "AUTH-MUTATION",
          severity: "high",
          category: "auth",
          file,
          line: lineNumber(content, mutation.index),
          message: `Mutation "${mutation.name}" may lack auth guard`,
          fixHint: "Add `await requireStaff(ctx)` at the start of the handler",
          agentAction: "add_auth_guard",
          evidence: `export const ${mutation.name} = mutation`,
        });
      } else if (usesWeakAuth) {
        addFinding({
          id: "AUTH-WEAK",
          severity: "medium",
          category: "auth",
          file,
          line: lineNumber(content, mutation.index),
          message: `Mutation "${mutation.name}" uses getUserIdentity without requireStaff`,
          fixHint: "Use requireStaff(ctx) instead of optional identity lookup",
          agentAction: "strengthen_auth_guard",
        });
      }
    }
  }
}

function checkInternalActionAuth(convexFiles) {
  const publicAuthQueries = ["requireStaff", "getAuthUserId"];

  for (const file of convexFiles) {
    const content = readText(file);
    if (!content || !content.includes("internalAction")) continue;

    for (const match of content.matchAll(/ctx\.runQuery\(api\.((?:[a-zA-Z0-9_]+\.)+[a-zA-Z0-9_]+)/g)) {
      const fullPath = match[1];
      const segments = fullPath.split(".");
      const fn = segments.at(-1);
      const importPath = segments.slice(0, -1).join("/");
      const targetPath = resolve(ROOT, "convex", `${importPath}.ts`);
      const target = readText(targetPath);
      if (!target) continue;

      const fnChunk = target.match(
        new RegExp(`export const ${fn} = query\\([\\s\\S]{0,1200}?handler:`),
      )?.[0];
      if (!fnChunk) continue;

      const isAuthGated = publicAuthQueries.some((p) => fnChunk.includes(p));
      if (isAuthGated) {
        addFinding({
          id: "AUTH-INTERNAL-ACTION",
          severity: "critical",
          category: "auth",
          file,
          line: lineNumber(content, match.index),
          message: `Internal action calls auth-gated public query api.${fullPath}`,
          fixHint: "Create an internalQuery that reads via ctx.db.get without auth; use from cron/actions",
          agentAction: "add_internal_query_for_cron",
          evidence: match[0],
        });
      }
    }
  }
}

function checkTenancyLeaks(convexFiles) {
  const rules = [
    {
      file: "convex/invoices.ts",
      pattern: /listRecurringByClient[\s\S]{0,800}?\.withIndex\("by_client"/,
      id: "TENANT-RECURRING-LIST",
      message: "listRecurringByClient queries by clientId only — may leak cross-tenant data",
      fixHint: "Filter by userId after requireStaff, or use a composite index",
    },
    {
      file: "convex/activityLogs.ts",
      pattern: /cleanupOldActivities[\s\S]{0,600}?\.query\("activityLogs"\)[\s\S]{0,200}?\.collect\(\)/,
      id: "TENANT-ACTIVITY-CLEANUP",
      message: "cleanupOldActivities deletes activity logs globally, not per user",
      fixHint: "Scope deletion to caller userId or make internalMutation for cron only",
    },
  ];

  for (const rule of rules) {
    const fullPath = resolve(ROOT, rule.file);
    const content = readText(fullPath);
    if (content && rule.pattern.test(content)) {
      addFinding({
        id: rule.id,
        severity: "high",
        category: "security",
        file: fullPath,
        message: rule.message,
        fixHint: rule.fixHint,
        agentAction: "add_userid_scope",
      });
    }
  }
}

// ============================================================
// KNOWN FUNCTIONALITY REGRESSIONS
// ============================================================

function checkKnownRegressions() {
  const signPage = readText(resolve(ROOT, "src/pages/signing/SignPage.tsx"));
  if (signPage) {
    const callsSign = /signMutation\s*\(\s*\{[\s\S]*?signerEmail/.test(signPage);
    if (signPage.includes("signMutation({") && !callsSign) {
      addFinding({
        id: "FUNC-ESIGN-EMAIL",
        severity: "critical",
        category: "functionality",
        file: resolve(ROOT, "src/pages/signing/SignPage.tsx"),
        message: "SignPage calls esignatures.sign without signerEmail",
        fixHint: "Pass signerEmail: request.recipientEmail in signMutation args",
        agentAction: "fix_esignature_submit",
        evidence: "Backend requires signerEmail; UI omits it",
      });
    }
  }

  const trialGuard = readText(resolve(ROOT, "src/components/TrialGuard.tsx"));
  if (trialGuard) {
    const ignoresHasAccess =
      /!trialStatus\.isTrialActive/.test(trialGuard) &&
      !/hasAccess/.test(trialGuard);
    if (ignoresHasAccess) {
      addFinding({
        id: "FUNC-TRIAL-GRACE",
        severity: "high",
        category: "functionality",
        file: resolve(ROOT, "src/components/TrialGuard.tsx"),
        message: "TrialGuard ignores backend hasAccess / grace period",
        fixHint: "Block only when trialStatus.hasAccess === false",
        agentAction: "align_trial_guard_with_access_policy",
      });
    }
  }

  const intake = readText(resolve(ROOT, "convex/intake.ts"));
  if (intake) {
    if (/existingSameEmail\.length > 0/.test(intake) && !/existingSameEmail\.length > 1/.test(intake) && intake.includes("convertLead")) {
      addFinding({
        id: "FUNC-INTAKE-CONFLICT",
        severity: "high",
        category: "functionality",
        file: resolve(ROOT, "convex/intake.ts"),
        message: "convertLead conflict check flags every conversion as potential_conflict",
        fixHint: "Use existingSameEmail.length > 1 or exclude the newly created clientId",
        agentAction: "fix_intake_conflict_check",
      });
    }
  }

  const invoices = readText(resolve(ROOT, "convex/invoices.ts"));
  if (invoices) {
    const createBlock = invoices.match(/createRecurring[\s\S]{0,1200}?handler:[\s\S]{0,800}?insert\("recurringInvoices"/)?.[0];
    if (createBlock && createBlock.includes("endDate: v.optional") && !createBlock.includes("endDate: args.endDate")) {
      addFinding({
        id: "FUNC-RECURRING-ENDDATE",
        severity: "high",
        category: "functionality",
        file: resolve(ROOT, "convex/invoices.ts"),
        message: "createRecurring accepts endDate but does not persist it",
        fixHint: "Add endDate: args.endDate to the recurringInvoices insert",
        agentAction: "persist_recurring_end_date",
      });
    }
  }

  const appTsx = readText(resolve(ROOT, "src/App.tsx"));
  if (appTsx) {
    const hasTopLevelPublicSign =
      /<Routes>[\s\S]*?path="\/sign\/:token"[\s\S]*?path="\*"/.test(appTsx);
    const signedOutCatchAll =
      /<SignedOut>[\s\S]*path="\*"[\s\S]*RedirectToSignIn/.test(appTsx);
    const publicRoutesBeforeCatchAll =
      /path="\/sign\/:token"[\s\S]*path="\*"/.test(appTsx) &&
      !/<SignedOut>[\s\S]*path="\/sign\/:token"/.test(appTsx);

    if (hasTopLevelPublicSign && signedOutCatchAll && !publicRoutesBeforeCatchAll) {
      addFinding({
        id: "FUNC-ROUTE-SIGN",
        severity: "critical",
        category: "functionality",
        file: resolve(ROOT, "src/App.tsx"),
        message: "Public /sign/:token route conflicts with SignedOut RedirectToSignIn catch-all",
        fixHint: "Exclude /sign/:token and /invite/:token from SignedOut * redirect",
        agentAction: "fix_public_signing_routes",
      });
    }
  }

  const invite = readText(resolve(ROOT, "src/pages/InviteAccept.tsx"));
  if (invite && invite.includes('navigate(`/sign-in?') && !invite.includes("SignInButton")) {
    addFinding({
      id: "FUNC-INVITE-SIGNIN",
      severity: "medium",
      category: "functionality",
      file: resolve(ROOT, "src/pages/InviteAccept.tsx"),
      message: "InviteAccept navigates to /sign-in which is not defined in App.tsx",
      fixHint: "Use Clerk SignInButton or forceRedirectUrl instead of /sign-in",
      agentAction: "fix_invite_signin_flow",
    });
  }
}

function checkMissingImports(srcFiles) {
  const deletedUi = [
    "animated-background",
    "animated-list",
    "enhanced-hero",
    "floating-dock",
  ];

  for (const file of srcFiles) {
    const content = readText(file);
    if (!content) continue;
    for (const mod of deletedUi) {
      if (content.includes(`@/components/ui/${mod}`) && !file.includes("__tests__")) {
        addFinding({
          id: "FUNC-MISSING-IMPORT",
          severity: "critical",
          category: "functionality",
          file,
          message: `Imports deleted module @/components/ui/${mod}`,
          fixHint: "Remove import or restore component; update tests mocks if needed",
          agentAction: "fix_broken_import",
        });
      }
    }
  }
}

// ============================================================
// REPORT
// ============================================================

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

function summarize() {
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  const byCategory = {};
  for (const f of findings) {
    bySeverity[f.severity] = (bySeverity[f.severity] || 0) + 1;
    byCategory[f.category] = (byCategory[f.category] || 0) + 1;
  }
  return { bySeverity, byCategory };
}

function writeMarkdownReport(report) {
  const lines = [
    "# Agent Audit Report",
    "",
    `**Generated:** ${report.generatedAt}`,
    `**Duration:** ${report.durationSeconds}s`,
    `**Mode:** ${report.mode}`,
    `**Changed files:** ${report.changedFileCount}`,
    "",
    "## Summary",
    "",
    "| Severity | Count |",
    "|----------|-------|",
    `| Critical | ${report.summary.bySeverity.critical || 0} |`,
    `| High | ${report.summary.bySeverity.high || 0} |`,
    `| Medium | ${report.summary.bySeverity.medium || 0} |`,
    `| Low | ${report.summary.bySeverity.low || 0} |`,
    `| Info | ${report.summary.bySeverity.info || 0} |`,
    "",
    "## Agent quick actions",
    "",
    "Prioritized `agentAction` values for autonomous fixes:",
    "",
  ];

  const actions = [
    ...new Set(
      report.findings
        .filter((f) => f.agentAction && f.agentAction !== "none")
        .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
        .map((f) => f.agentAction),
    ),
  ];
  for (const action of actions) {
    lines.push(`- \`${action}\``);
  }

  lines.push("", "## Findings", "");

  const sorted = [...report.findings].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  for (const f of sorted) {
    if (f.severity === "info") continue;
    lines.push(`### [${f.id}] ${f.severity.toUpperCase()} — ${f.message}`);
    if (f.file) lines.push(`- **File:** \`${f.file}\`${f.line ? `:${f.line}` : ""}`);
    lines.push(`- **Category:** ${f.category}`);
    lines.push(`- **Fix:** ${f.fixHint}`);
    if (f.agentAction) lines.push(`- **Agent action:** \`${f.agentAction}\``);
    if (f.evidence) {
      lines.push("- **Evidence:**");
      lines.push("  ```");
      lines.push(`  ${String(f.evidence).split("\n").slice(0, 8).join("\n  ")}`);
      lines.push("  ```");
    }
    lines.push("");
  }

  writeFileSync(REPORT_MD, lines.join("\n"), "utf-8");
}

function printConsoleSummary(report) {
  console.log("\n  LegalFlow Agent Audit");
  console.log("  " + "=".repeat(50));
  console.log(`  Mode: ${report.mode} | ${report.durationSeconds}s | ${report.changedFileCount} files`);
  console.log(
    `  Critical: ${report.summary.bySeverity.critical || 0} | High: ${report.summary.bySeverity.high || 0} | Medium: ${report.summary.bySeverity.medium || 0}`,
  );
  console.log(`  Report: ${relative(ROOT, REPORT_JSON)}`);
  console.log("  " + "=".repeat(50));

  const actionable = report.findings
    .filter((f) => f.severity !== "info")
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    .slice(0, 15);

  for (const f of actionable) {
    const loc = f.file ? ` (${f.file}${f.line ? `:${f.line}` : ""})` : "";
    console.log(`  [${f.severity.toUpperCase()}] ${f.id}: ${f.message}${loc}`);
  }

  if (actionable.length < report.findings.filter((f) => f.severity !== "info").length) {
    console.log("  ... see full report JSON for remaining findings");
  }
  console.log("");
}

// ============================================================
// MAIN
// ============================================================

async function main() {
  if (!existsSync(resolve(ROOT, ".git"))) {
    console.error("Run from the LegalFlow git repository root.");
    process.exit(1);
  }

  mkdirSync(REPORT_DIR, { recursive: true });

  const changedFiles = getChangedFiles();
  const { convex, src } = listSourceFiles(changedFiles);
  const allFiles = [...convex, ...src];
  const apiSurface = parseConvexApiSurface();

  // Automated gates
  checkTypeScript();
  checkBuild();
  checkTests();

  // Static analysis
  checkSecrets(allFiles);
  checkDangerousCode(allFiles);
  checkEnvFileChanges(changedFiles);
  checkConvexAuth(FULL_SCAN ? walkDir(resolve(ROOT, "convex"), [".ts"]) : convex);
  checkInternalActionAuth(FULL_SCAN ? walkDir(resolve(ROOT, "convex"), [".ts"]) : convex);
  checkTenancyLeaks(convex);
  checkApiReferences(FULL_SCAN ? walkDir(resolve(ROOT, "src"), [".ts", ".tsx"]) : src, apiSurface);
  checkMissingImports(src);
  checkKnownRegressions();

  const summary = summarize();
  const report = {
    generatedAt: new Date().toISOString(),
    durationSeconds: Number(((Date.now() - START) / 1000).toFixed(1)),
    mode: FULL_SCAN ? "full" : "incremental",
    changedFileCount: changedFiles.length,
    summary,
    findings: findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]),
    agentInstructions: {
      readFirst: [
        "convex/_generated/ai/guidelines.md",
        "AGENTS.md",
        "scripts/AGENT_AUDIT.md",
      ],
      reportPath: relative(ROOT, REPORT_JSON),
      fixPriority: [
        "critical build/test failures",
        "critical security (SEC-*, AUTH-INTERNAL-ACTION)",
        "critical functionality (FUNC-ESIGN-EMAIL, FUNC-ROUTE-SIGN)",
        "high auth/tenancy issues (AUTH-MUTATION, TENANT-*)",
        "high known regressions (FUNC-*)",
      ],
      verifyAfterFix: [
        "bunx tsc --noEmit",
        "bun run build",
        "bun run test:run",
        "node scripts/agent-audit.mjs --full --skip-build",
      ],
    },
  };

  writeFileSync(REPORT_JSON, JSON.stringify(report, null, 2), "utf-8");
  writeMarkdownReport(report);
  printConsoleSummary(report);

  if (OUTPUT_MARKDOWN) {
    console.log(readFileSync(REPORT_MD, "utf-8"));
  }

  if (CI_MODE) {
    const blocking =
      (summary.bySeverity.critical || 0) + (summary.bySeverity.high || 0);
    if (blocking > 0) process.exit(1);
  }
}

main().catch((err) => {
  console.error("Agent audit failed:", err);
  process.exit(1);
});
