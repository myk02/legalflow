/**
 * Clerk Backend API helpers (Convex actions with "use node").
 */

const CLERK_API_BASE = "https://api.clerk.com/v1";

export type ClerkOAuthToken = {
  token: string;
  scopes: string;
  expiresAt: number | null;
};

function clerkSecretKey(): string {
  const key = process.env.CLERK_SECRET_KEY;
  if (!key) {
    throw new Error(
      "CLERK_SECRET_KEY is not set in Convex environment variables. Add it from the Clerk Dashboard."
    );
  }
  return key;
}

async function clerkFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${CLERK_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${clerkSecretKey()}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Clerk API error (${res.status}): ${body}`);
  }

  return res.json() as Promise<T>;
}

/** Stable error codes surfaced to the UI so it can show targeted guidance. */
export const CLERK_GOOGLE_ERROR_CODES = {
  /** The Google client secret configured in the Clerk dashboard was rejected. */
  CREDENTIALS_INVALID: "GOOGLE_CREDENTIALS_INVALID",
} as const;

function mapClerkGoogleError(error: unknown): never {
  const raw = error instanceof Error ? error.message : String(error);

  // Google rejects the client_id/client_secret pair configured in Clerk
  // (dashboard SSO settings). Only an admin can fix this — surface it clearly.
  if (/invalid_client|client secret/i.test(raw)) {
    throw new Error(
      `${CLERK_GOOGLE_ERROR_CODES.CREDENTIALS_INVALID}: Google rejected this app's OAuth credentials. ` +
        `An administrator must update the Google client secret in the Clerk dashboard ` +
        `(Configure → SSO Connections → Google) to match Google Cloud Console.`
    );
  }

  throw error;
}

/** OAuth access token for the user's linked Google account (sign-in provider). */
export async function fetchClerkGoogleOAuthToken(
  clerkUserId: string
): Promise<ClerkOAuthToken | null> {
  let response: {
    data: Array<{
      token: string;
      scopes?: string;
      expires_at?: number | null;
    }>;
  };
  try {
    response = await clerkFetch(
      `/users/${encodeURIComponent(clerkUserId)}/oauth_access_tokens/oauth_google`
    );
  } catch (error) {
    mapClerkGoogleError(error);
  }

  const entry = response.data?.[0];
  if (!entry?.token) return null;

  return {
    token: entry.token,
    scopes: entry.scopes ?? "",
    expiresAt: entry.expires_at ?? null,
  };
}

export async function fetchClerkUserPrimaryEmail(clerkUserId: string): Promise<string | null> {
  const user = await clerkFetch<{
    email_addresses?: Array<{ id: string; email_address: string }>;
    primary_email_address_id?: string | null;
  }>(`/users/${encodeURIComponent(clerkUserId)}`);

  const emails = user.email_addresses ?? [];
  if (emails.length === 0) return null;

  if (user.primary_email_address_id) {
    const primary = emails.find((e) => e.id === user.primary_email_address_id);
    if (primary) return primary.email_address;
  }

  return emails[0].email_address;
}

export async function fetchGoogleEmailFromToken(accessToken: string): Promise<string | null> {
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { email?: string };
  return data.email ?? null;
}

export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

export function tokenHasGmailSendScope(scopes: string): boolean {
  return scopes.includes("gmail.send") || scopes.includes(GMAIL_SEND_SCOPE);
}
