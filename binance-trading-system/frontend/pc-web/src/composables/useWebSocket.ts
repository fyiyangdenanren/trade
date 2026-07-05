import { ref, onUnmounted } from 'vue'
import { WS_URL, WS_RECONNECT_DELAY, WS_HEARTBEAT_INTERVAL, WS_MAX_RECONNECT_DELAY } from '@/utils/constants'

export interface WsMessage {
  channel: string
  data: any
  type?: string
}

export type WsCallback = (data: any) => void

export function useWebSocket() {
  const ws = ref<WebSocket | null>(null)
  const isConnected = ref(false)
  const reconnectAttempts = ref(0)
  const subscriptions = ref<Map<string, WsCallback[]>>(new Map())

  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null

  function connect() {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) return

    try {
      ws.value = new WebSocket(WS_URL)

      ws.value.onopen = () => {
        isConnected.value = true
        reconnectAttempts.value = 0
        startHeartbeat()

        // Resubscribe all channels
        subscriptions.value.forEach((_callbacks, channel) => {
          sendSubscription(channel)
        })
      }

      ws.value.onmessage = (event: MessageEvent) => {
        try {
          const message: WsMessage = JSON.parse(event.data)

          // Handle heartbeat pong
          if (message.type === 'pong') {
            return
          }

          // Dispatch to channel callbacks
          const channel = message.channel || message.type
          if (channel && subscriptions.value.has(channel)) {
            const callbacks = subscriptions.value.get(channel)!
            callbacks.forEach((cb) => cb(message.data !== undefined ? message.data : message))
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error)
        }
      }

      ws.value.onerror = (error: Event) => {
        console.error('WebSocket error:', error)
      }

      ws.value.onclose = () => {
        isConnected.value = false
        stopHeartbeat()
        scheduleReconnect()
      }
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error)
      scheduleReconnect()
    }
  }

  function disconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    stopHeartbeat()
    if (ws.value) {
      ws.value.close()
      ws.value = null
    }
    isConnected.value = false
  }

  function sendSubscription(channel: string) {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) return
    ws.value.send(
      JSON.stringify({
        type: 'subscribe',
        channel,
      })
    )
  }

  function sendUnsubscription(channel: string) {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) return
    ws.value.send(
      JSON.stringify({
        type: 'unsubscribe',
        channel,
      })
    )
  }

  function subscribe(channel: string, callback: WsCallback) {
    const existing = subscriptions.value.get(channel) || []
    existing.push(callback)
    subscriptions.value.set(channel, existing)

    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      sendSubscription(channel)
    }
  }

  function unsubscribe(channel: string, callback?: WsCallback) {
    if (callback) {
      const existing = subscriptions.value.get(channel) || []
      const filtered = existing.filter((cb) => cb !== callback)
      if (filtered.length > 0) {
        subscriptions.value.set(channel, filtered)
      } else {
        subscriptions.value.delete(channel)
        sendUnsubscription(channel)
      }
    } else {
      subscriptions.value.delete(channel)
      sendUnsubscription(channel)
    }
  }

  function send(data: any) {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      ws.value.send(typeof data === 'string' ? data : JSON.stringify(data))
    }
  }

  function startHeartbeat() {
    stopHeartbeat()
    heartbeatTimer = setInterval(() => {
      send({ type: 'ping' })
    }, WS_HEARTBEAT_INTERVAL)
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
  }

  function scheduleReconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
    }

    const delay = Math.min(
      WS_RECONNECT_DELAY * Math.pow(2, reconnectAttempts.value),
      WS_MAX_RECONNECT_DELAY
    )

    reconnectAttempts.value++

    reconnectTimer = setTimeout(() => {
      connect()
    }, delay)
  }

  onUnmounted(() => {
    disconnect()
  })

  return {
    isConnected,
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    send,
  }
}