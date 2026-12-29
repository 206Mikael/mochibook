/**
 * Local PIN hashing via Web Crypto API (SHA-256)
 */
export async function hashPin(pin) {
  const data = new TextEncoder().encode(`mochibook-pin-v1:${pin}`);
  if (crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for non-secure context
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return 'fallback-' + (h >>> 0).toString(16);
}
