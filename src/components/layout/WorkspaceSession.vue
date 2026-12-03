<script setup lang="ts">
import { LockKeyhole, LogOut } from 'lucide-vue-next'
import { nextTick, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { t } from '@/data/locale'

type Session = 'active' | 'locked' | 'signed-out'
type SavedLock = { salt: string; digest: string }
const mode = defineModel<Session>({ required: true })
const storageKey = 'northstar.demo-session'
const action = ref<'lock' | 'logout' | null>(null)
const actionOpen = ref(false)
const passcode = ref('')
const passwordInput = ref<HTMLInputElement>()
const status = ref<'invalid' | 'short' | ''>('')
const busy = ref(false)
let lock: SavedLock | undefined
let tabPasscode: string | undefined
let previousFocus: HTMLElement | null = null

try {
  const saved = sessionStorage.getItem(storageKey)
  if (saved === 'signed-out') mode.value = 'signed-out'
  else if (saved && crypto.subtle) {
    const candidate: SavedLock = JSON.parse(saved)
    if (typeof candidate?.salt === 'string' && typeof candidate?.digest === 'string') {
      lock = candidate
      mode.value = 'locked'
    }
  }
} catch {
  // A new demo session can start without browser storage.
}

async function digest(salt: string, code: string) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${code}`))
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('')
}

function saveSession(value?: string) {
  try {
    if (value) sessionStorage.setItem(storageKey, value)
    else sessionStorage.removeItem(storageKey)
  } catch {
    // The demo remains usable in this tab.
  }
}

function request(next: 'lock' | 'logout', trigger?: HTMLElement | null) {
  previousFocus = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
  action.value = next
  status.value = ''
  passcode.value = ''
  actionOpen.value = true
}

function restoreFocus(event: Event) {
  if (mode.value !== 'active') {
    event.preventDefault()
    return
  }
  if (previousFocus?.isConnected) {
    event.preventDefault()
    previousFocus.focus()
  }
}

function signOut() {
  lock = undefined
  tabPasscode = undefined
  passcode.value = ''
  actionOpen.value = false
  saveSession('signed-out')
  mode.value = 'signed-out'
}

async function lockSession() {
  if (busy.value) return
  if (passcode.value.length < 4) {
    status.value = 'short'
    return
  }
  busy.value = true
  try {
    const salt = crypto.getRandomValues(new Uint32Array(4)).join('.')
    lock = { salt, digest: await digest(salt, passcode.value) }
    saveSession(JSON.stringify(lock))
  } catch {
    tabPasscode = passcode.value
  } finally {
    passcode.value = ''
    busy.value = false
  }
  actionOpen.value = false
  mode.value = 'locked'
  await nextTick()
  passwordInput.value?.focus()
}

async function unlock() {
  if (busy.value) return
  busy.value = true
  try {
    const valid = lock ? await digest(lock.salt, passcode.value) === lock.digest : passcode.value === tabPasscode
    if (valid) {
      restoreSession()
      return
    }
    status.value = 'invalid'
  } catch {
    status.value = 'invalid'
  } finally {
    busy.value = false
    passcode.value = ''
  }
  passwordInput.value?.focus()
}

function restoreSession() {
  lock = undefined
  tabPasscode = undefined
  status.value = ''
  saveSession()
  mode.value = 'active'
}

defineExpose({ request, signOut })
</script>

<template>
  <Dialog v-model:open="actionOpen">
    <DialogContent @close-auto-focus="restoreFocus">
      <DialogTitle class="dialog-title">{{ action === 'lock' ? t('锁定工作台', 'Lock workspace') : t('退出登录', 'Sign out') }}</DialogTitle>
      <DialogDescription class="dialog-description">
        {{ action === 'lock'
          ? t('设置至少 4 位的临时口令，用于解锁此演示会话。', 'Set a temporary passcode of at least 4 characters to unlock this demo session.')
          : t('退出当前浏览器的演示会话。', 'End the demo session in this browser tab.') }}
      </DialogDescription>
      <form v-if="action === 'lock'" class="session-form" @submit.prevent="lockSession">
        <label>{{ t('解锁口令', 'Unlock passcode') }}
          <input v-model="passcode" type="password" autocomplete="new-password" required maxlength="100" @input="status = ''">
        </label>
        <p v-if="status === 'short'" role="alert">{{ t('请输入至少 4 位口令。', 'Enter a passcode of at least 4 characters.') }}</p>
        <div class="session-actions">
          <DialogClose as-child><Button variant="outline" :disabled="busy">{{ t('取消', 'Cancel') }}</Button></DialogClose>
          <Button type="submit" :disabled="busy">{{ t('锁定', 'Lock') }}</Button>
        </div>
      </form>
      <div v-else class="session-actions">
        <DialogClose as-child><Button variant="outline">{{ t('取消', 'Cancel') }}</Button></DialogClose>
        <Button @click="signOut">{{ t('退出登录', 'Sign out') }}</Button>
      </div>
    </DialogContent>
  </Dialog>

  <main v-if="mode !== 'active'" class="session-screen">
    <section class="session-card">
      <component :is="mode === 'locked' ? LockKeyhole : LogOut" class="session-icon" :size="28" aria-hidden="true" />
      <h1>{{ mode === 'locked' ? t('工作台已锁定', 'Workspace locked') : t('演示会话已退出', 'Demo session signed out') }}</h1>
      <form v-if="mode === 'locked'" class="session-form" @submit.prevent="unlock">
        <label>{{ t('解锁口令', 'Unlock passcode') }}
          <input ref="passwordInput" v-model="passcode" type="password" autocomplete="current-password" required maxlength="100" @input="status = ''">
        </label>
        <p v-if="status === 'invalid'" role="alert">{{ t('口令不正确。', 'Incorrect passcode.') }}</p>
        <Button type="submit" :disabled="busy">{{ t('解锁', 'Unlock') }}</Button>
        <Button type="button" variant="ghost" @click="signOut">{{ t('返回登录', 'Return to sign-in') }}</Button>
      </form>
      <Button v-else @click="restoreSession">{{ t('进入演示工作台', 'Open demo workspace') }}</Button>
    </section>
  </main>
</template>

<style scoped>
.session-screen { display: grid; min-height: 100dvh; place-items: center; padding: 20px; background: var(--page-bg); }
.session-card { display: grid; width: min(100%, 360px); gap: 18px; padding: 26px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
.session-card h1 { font-size: 1.3rem; font-weight: 700; }
.session-icon { color: var(--primary); }
.session-form { display: grid; gap: 10px; margin-top: 12px; }
.session-form label { display: grid; gap: 6px; font-size: .875rem; font-weight: 600; }
.session-form input { min-width: 0; min-height: 41px; padding: 8px 10px; border: 1px solid var(--input); border-radius: var(--radius); background: var(--card); }
.session-form p { color: var(--destructive); font-size: .875rem; }
.session-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 10px; }
</style>
