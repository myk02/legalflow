const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
]);

function isIpv4(hostname: string): boolean {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
}

function isPrivateIpv4(hostname: string): boolean {
  if (!isIpv4(hostname)) return false;
  const parts = hostname.split(".").map((part) => Number(part));
  if (parts.some((part) => part > 255)) {
    return false;
  }

  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIpv6(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    normalized === "::1" ||
    normalized === "::" ||
    /^f[cd][0-9a-f]{2}:/.test(normalized) ||
    /^fe[89ab][0-9a-f]:/.test(normalized) ||
    /^ff[0-9a-f]{2}:/.test(normalized) ||
    // IPv4-mapped IPv6 addresses can bypass IPv4 range checks otherwise.
    /^::ffff:(?:\d{1,3}\.){3}\d{1,3}$/.test(normalized) ||
    /^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(normalized)
  );
}

/** Reject webhook targets that could reach internal networks (SSRF mitigation). */
export function assertSafeWebhookUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid webhook URL");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Webhook URL must use HTTP or HTTPS");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (parsed.username || parsed.password) {
    throw new Error("Webhook URL cannot contain credentials");
  }
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new Error("Webhook URL cannot target localhost or loopback addresses");
  }

  if (hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new Error("Webhook URL cannot target internal hostnames");
  }

  if (isPrivateIpv4(hostname) || isPrivateIpv6(hostname)) {
    throw new Error("Webhook URL cannot target private network addresses");
  }

  return parsed;
}
