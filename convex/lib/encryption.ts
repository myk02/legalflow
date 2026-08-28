/**
 * Cryptographic utilities for encrypting sensitive data at rest.
 *
 * Uses AES-256-GCM via the Web Crypto API with a key derived from
 * the TOKEN_ENCRYPTION_KEY environment variable.
 *
 * v2 format (current): "v2:iv:base64|ciphertext:base64|tag:base64"
 *   The AES key is SHA-256(TOKEN_ENCRYPTION_KEY) — proper extraction that
 *   uses the full entropy of the secret instead of padding/truncating raw
 *   ASCII to 32 bytes.
 *
 * Legacy format (no prefix): "iv:base64|ciphertext:base64|tag:base64"
 *   Still decryptable via the old padded-derivation fallback; anything
 *   decrypted from the legacy format is re-encrypted on next save.
 */

const ALGORITHM = "AES-GCM";

const encoder = new TextEncoder();

function getEncryptionKeyMaterial(): string {
  const key = process.env.TOKEN_ENCRYPTION_KEY;
  if (!key) {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY is not set. Add it to your Convex environment variables."
    );
  }
  return key;
}

async function deriveKeyV2(keyMaterial: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(keyMaterial));
  return await crypto.subtle.importKey(
    "raw",
    digest,
    { name: ALGORITHM },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Legacy derivation — padded/truncated ASCII. Kept for decryption only. */
async function deriveKeyLegacy(keyMaterial: string): Promise<CryptoKey> {
  const keyData = encoder.encode(keyMaterial.padEnd(32).slice(0, 32));
  return await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: ALGORITHM },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypt a plaintext string using AES-256-GCM (v2 key derivation).
 */
export async function encrypt(plaintext: string): Promise<string> {
  const key = await deriveKeyV2(getEncryptionKeyMaterial());
  const iv = crypto.getRandomValues(new Uint8Array(12)) as Uint8Array<ArrayBuffer>; // 96-bit IV for GCM
  const encrypted = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv: iv as unknown as BufferSource },
    key,
    encoder.encode(plaintext)
  );

  // GCM appends the auth tag to the ciphertext (last 16 bytes)
  const encryptedArray = new Uint8Array(encrypted);
  const ciphertext = encryptedArray.slice(0, encryptedArray.length - 16);
  const tag = encryptedArray.slice(encryptedArray.length - 16);

  const ivB64 = btoa(String.fromCharCode(...iv));
  const ciphertextB64 = btoa(String.fromCharCode(...ciphertext));
  const tagB64 = btoa(String.fromCharCode(...tag));

  return `v2:iv:${ivB64}|ciphertext:${ciphertextB64}|tag:${tagB64}`;
}

/**
 * Decrypt a string produced by encrypt() (v2) or the legacy scheme.
 */
export async function decrypt(encryptedString: string): Promise<string> {
  const keyMaterial = getEncryptionKeyMaterial();
  const isV2 = encryptedString.startsWith("v2:");
  const body = isV2 ? encryptedString.slice(3) : encryptedString;

  const parts = body.split("|");
  const ivB64 = parts[0].replace("iv:", "");
  const ciphertextB64 = parts[1].replace("ciphertext:", "");
  const tagB64 = parts[2]?.replace("tag:", "") ?? "";

  const iv = Uint8Array.from(atob(ivB64), (c) => c.charCodeAt(0));
  const ciphertext = Uint8Array.from(atob(ciphertextB64), (c) =>
    c.charCodeAt(0)
  );
  const tag = Uint8Array.from(atob(tagB64), (c) => c.charCodeAt(0));

  // Recombine ciphertext + tag for GCM
  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext);
  combined.set(tag, ciphertext.length);

  if (isV2) {
    return await decryptWith(await deriveKeyV2(keyMaterial), iv, combined);
  }

  // Legacy payload — try the historical padded derivation.
  try {
    return await decryptWith(await deriveKeyLegacy(keyMaterial), iv, combined);
  } catch {
    // Also accept payloads produced by a v2 encryptor without the prefix
    // (defensive: mixed-version writers).
    return await decryptWith(await deriveKeyV2(keyMaterial), iv, combined);
  }
}

async function decryptWith(
  key: CryptoKey,
  iv: Uint8Array,
  data: Uint8Array
): Promise<string> {
  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv: iv as unknown as BufferSource },
    key,
    data as unknown as BufferSource
  );
  return new TextDecoder().decode(decrypted);
}

/**
 * Check if a string looks like an encrypted token (either version).
 */
export function isEncrypted(value: string): boolean {
  const body = value.startsWith("v2:") ? value.slice(3) : value;
  return body.startsWith("iv:") && body.includes("|ciphertext:") && body.includes("|tag:");
}
