import { onMounted, onUnmounted, ref, watch } from 'vue'
import { appearancePreferences } from '@/data/appearance'

declare const __SHADCN_VUE_ADMIN_BUILD__: string

export function useReleaseCheck() {
  const updateAvailable = ref(false)
  let dismissed = ''
  let incoming = ''
  let checking = false
  let timer: number | undefined
  let request: AbortController | undefined

  async function check() {
    if (import.meta.env.DEV || !appearancePreferences.checkUpdates || document.hidden || checking) return
    checking = true
    request = new AbortController()
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store', signal: request.signal })
      if (!response.ok) return
      const value: { build?: unknown } = await response.json()
      if (appearancePreferences.checkUpdates && typeof value.build === 'string' && value.build !== __SHADCN_VUE_ADMIN_BUILD__ && value.build !== dismissed) {
        incoming = value.build
        updateAvailable.value = true
      }
    } catch {
      // The next scheduled check can retry when the deployment is reachable.
    } finally {
      checking = false
      request = undefined
    }
  }

  function dismissUpdate() {
    dismissed = incoming
    updateAvailable.value = false
  }

  watch(() => appearancePreferences.checkUpdates, enabled => {
    if (enabled) void check()
    else {
      request?.abort()
      updateAvailable.value = false
    }
  })

  onMounted(() => {
    if (import.meta.env.DEV) return
    void check()
    timer = window.setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
  })
  onUnmounted(() => {
    if (timer !== undefined) window.clearInterval(timer)
    document.removeEventListener('visibilitychange', check)
    request?.abort()
  })

  return { updateAvailable, dismissUpdate }
}
