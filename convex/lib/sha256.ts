/**
 * SHA-256 helper shared by e-signature sealing and verification.
 * Works in both the V8 (queries/mutations) and Node (actions) runtimes.
 */
export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  // Copy into a fresh buffer so we always hand crypto.subtle a plain
  // ArrayBuffer regardless of the caller's TypedArray generics.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    copy.buffer as ArrayBuffer,
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
