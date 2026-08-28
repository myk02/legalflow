import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import App from "./App.tsx";
import ConfigError from "./components/ConfigError";
import { hasValidConfig } from "./lib/config";
import "./index.css";

// Initialize Sentry as early as possible in the app lifecycle
// Only enable Sentry in production or when explicitly configured
const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const isProduction = import.meta.env.MODE === 'production';

// Only initialize Sentry if DSN is provided AND we're in production
if (SENTRY_DSN && isProduction) {
  Sentry.init({
    dsn: SENTRY_DSN,
    sendDefaultPii: false,
    environment: import.meta.env.VITE_RUNTIME_ENV || import.meta.env.MODE,
    debug: false,
    release: `${import.meta.env.VITE_APP_VERSION || '0.0.0'}+${import.meta.env.VITE_GIT_SHA || ''}`,
    dist: import.meta.env.VITE_GIT_SHA || undefined,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration(),
    ],
    // Production-friendly defaults
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.01,
    replaysOnErrorSampleRate: 1.0,
    ignoreErrors: [
      // Common noisy/benign errors
      "ResizeObserver loop limit exceeded",
      "Non-Error promise rejection captured",
      /NetworkError.*load/,
    ],
    denyUrls: [
      // Ignore browser extensions and devtools
      /extensions\//i,
      /^chrome:\/\//i,
      /sentry-testkit/i,
    ],
    beforeSend(event) {
      // Drop aborted fetches and similar benign network issues
      const msg = event.exception?.values?.[0]?.value || event.message || '';
      if (/aborted|AbortError|cancelled/i.test(String(msg))) return null;
      return event;
    },
  });

  // Add helpful tags for triage
  Sentry.setTag('app_version', import.meta.env.VITE_APP_VERSION || '0.0.0');
  Sentry.setTag('git_sha', import.meta.env.VITE_GIT_SHA || '');

  // Explicitly capture global errors
  window.addEventListener("error", (event) => {
    Sentry.captureException(event.error || event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    Sentry.captureException((event as PromiseRejectionEvent).reason);
  });
}

const rootElement = document.getElementById("root")!;

// Early boot diagnostics to avoid blank screen on missing runtime config
if (import.meta.env.MODE === 'production' && !hasValidConfig) {
  createRoot(rootElement).render(<ConfigError />);
  // Best-effort: unregister stale service workers to prevent cached shell masking this message
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister())).catch(() => {});
  }
} else {
  createRoot(rootElement).render(<App />);
}
