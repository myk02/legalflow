import * as Sentry from "@sentry/react";

// Lightweight wrappers to standardize usage across the app
export function captureException(err: unknown, context?: Record<string, unknown>) {
  Sentry.withScope((scope) => {
    if (context) {
      Object.entries(context).forEach(([k, v]) => scope.setExtra(k, v as any));
    }
    Sentry.captureException(err);
  });
}

export function captureMessage(message: string, context?: Record<string, unknown>, level: Sentry.SeverityLevel = "error") {
  Sentry.withScope((scope) => {
    if (context) {
      Object.entries(context).forEach(([k, v]) => scope.setExtra(k, v as any));
    }
    scope.setLevel(level);
    Sentry.captureMessage(message);
  });
}

export function identifyUser(user: { id?: string | null; email?: string | null; name?: string | null } | null) {
  if (user && (user.id || user.email || user.name)) {
    Sentry.setUser({
      id: user.id || undefined,
      email: user.email || undefined,
      username: user.name || undefined,
    });
  } else {
    Sentry.setUser(null);
  }
}

export default Sentry;
