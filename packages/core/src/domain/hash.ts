// FNV-1a 64-bit hash via BigInt — works in both Node.js and browsers.
// Returns a 16-character lowercase hex string.

const FNV_PRIME = BigInt("0x00000100000001B3");
const FNV_OFFSET = BigInt("0xcbf29ce484222325");
const MASK64 = BigInt("0xFFFFFFFFFFFFFFFF");

/**
 * Computes FNV-1a 64-bit hash of a string (UTF-8 encoded).
 * Returns 16 lowercase hex characters.
 */
export function hash64Hex(input: string): string {
  let hash = FNV_OFFSET;
  const encoder = new TextEncoder();
  const bytes = encoder.encode(input);
  for (const byte of bytes) {
    hash = hash ^ BigInt(byte);
    hash = (hash * FNV_PRIME) & MASK64;
  }
  return hash.toString(16).padStart(16, "0");
}
