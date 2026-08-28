"use node";

import * as Sentry from "@sentry/node";

const SENTRY_DSN = process.env.SENTRY_DSN || "https://a8f545a4150d3dd9265a820dee88c0df@o4511582097702912.ingest.us.sentry.io/4511582100193280";

Sentry.init({
  dsn: SENTRY_DSN,
  environment: process.env.VITE_APP_ENV || process.env.NODE_ENV || "development",
  enabled: process.env.NODE_ENV === "production" || process.env.SENTRY_DSN !== undefined,
});

export function captureException(err: unknown, context?: Record<string, unknown>) {
  Sentry.withScope((scope) => {
    if (context) {
      Object.entries(context).forEach(([k, v]) => scope.setExtra(k, v));
    }
    Sentry.captureException(err);
  });
}

export function captureMessage(message: string, context?: Record<string, unknown>, level: Sentry.SeverityLevel = "error") {
  Sentry.withScope((scope) => {
    if (context) {
      Object.entries(context).forEach(([k, v]) => scope.setExtra(k, v));
    }
    scope.setLevel(level);
    Sentry.captureMessage(message);
  });
}

export function withSentry<TArgs extends Record<string, unknown>, TReturn>(
  fn: (args: TArgs) => Promise<TReturn>,
  name: string,
): (args: TArgs) => Promise<TReturn> {
  return async (args: TArgs): Promise<TReturn> => {
    try {
      return await fn(args);
    } catch (error) {
      captureException(error, { functionName: name, args: JSON.stringify(args) });
      throw error;
    }
  };
}

export default Sentry;
