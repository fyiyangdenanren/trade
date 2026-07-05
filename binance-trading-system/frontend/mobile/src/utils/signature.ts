import { HmacSHA256 } from 'crypto-js';

/**
 * Generate HMAC-SHA256 signature for API request authentication
 * @param queryString - The query string to sign
 * @param secretKey - The API secret key
 * @returns The hex-encoded HMAC-SHA256 signature
 */
export function generateSignature(
  queryString: string,
  secretKey: string,
): string {
  return HmacSHA256(queryString, secretKey).toString();
}

/**
 * Build a signed query string with timestamp and signature
 * @param params - The query parameters as an object
 * @param secretKey - The API secret key
 * @returns The complete query string with signature
 */
export function buildSignedQuery(
  params: Record<string, string | number | undefined>,
  secretKey: string,
): string {
  const timestamp = Date.now();
  const allParams: Record<string, string> = {
    ...Object.entries(params).reduce(
      (acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      },
      {} as Record<string, string>,
    ),
    timestamp: String(timestamp),
  };

  const sortedKeys = Object.keys(allParams).sort();
  const queryString = sortedKeys
    .map((key) => `${key}=${encodeURIComponent(allParams[key])}`)
    .join('&');

  const signature = generateSignature(queryString, secretKey);
  return `${queryString}&signature=${signature}`;
}