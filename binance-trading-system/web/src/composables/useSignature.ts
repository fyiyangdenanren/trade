import { useAuthStore } from '@/stores/auth'
import { generateSignature } from '@/utils/signature'

export function useSignature() {
  const authStore = useAuthStore()

  async function sign(data: string): Promise<string | null> {
    const secretKey = authStore.secretKey
    if (!secretKey) {
      console.warn('No secret key configured for signing')
      return null
    }
    return generateSignature(secretKey, data)
  }

  async function signRequest(
    method: string,
    path: string,
    params: Record<string, any> = {},
    body: string = ''
  ): Promise<{ timestamp: string; signature: string } | null> {
    const secretKey = authStore.secretKey
    if (!secretKey) {
      console.warn('No secret key configured for signing')
      return null
    }

    const timestamp = Date.now().toString()
    const queryString = Object.keys(params).length > 0
      ? new URLSearchParams(
          Object.entries(params).map(([k, v]) => [k, String(v)])
        ).toString()
      : ''
    const signData = `${timestamp}${method.toUpperCase()}${path}${queryString}${body}`
    const signature = await generateSignature(secretKey, signData)

    return { timestamp, signature }
  }

  return {
    sign,
    signRequest,
  }
}