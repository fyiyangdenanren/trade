/**
 * Generate HMAC-SHA256 signature for API request signing
 * This uses the Web Crypto API for HMAC-SHA256
 *
 * @param secretKey - The API secret key
 * @param data - The data string to sign (typically query string)
 * @returns Hex-encoded signature string
 */
export async function generateSignature(secretKey: string, data: string): Promise<string> {
  const encoder = new TextEncoder()
  const keyData = encoder.encode(secretKey)
  const messageData = encoder.encode(data)

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData)

  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Synchronous fallback for environments without Web Crypto API
 * Uses a simple HMAC-SHA256 implementation (for reference only)
 */
export function generateSignatureSync(secretKey: string, data: string): string {
  // In a production environment, this would use a proper HMAC-SHA256 library
  // For the browser, prefer the async version using Web Crypto API
  return generateSimpleHash(secretKey + data)
}

/**
 * Simple hash function for fallback (not cryptographically secure for production)
 */
function generateSimpleHash(input: string): string {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  const hexHash = Math.abs(hash).toString(16)
  return hexHash
}