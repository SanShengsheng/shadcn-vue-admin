<script setup lang="ts">
import { Copy, Pin, PinOff, RotateCcw, SlidersHorizontal, X } from 'lucide-vue-next'
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { computed, nextTick, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  appearancePreferences, getAppearanceOverrides, resetAppearancePreferences, setAppearancePreferences,
  type AppearancePreferences,
} from '@/data/appearance'
import { languageOptions, locale, setLocale, t } from '@/data/locale'
import { appearanceSections, type Field, type FieldValue } from './appearanceSections'
import PreferenceControl from './PreferenceControl.vue'
import PreferenceWidgets from './PreferenceWidgets.vue'

const props = defineProps<{ triggerId?: string }>()
const emit = defineEmits<{ clearCache: [] }>()
const open = defineModel<boolean>('open', { default: false })
const activeTab = ref<keyof typeof appearanceSections>('appearance')
const scroller = ref<HTMLDivElement>()
const copyBox = ref<HTMLTextAreaElement>()
const copiedText = ref('')
const confirmingClear = ref(false)
const feedback = ref<'saved' | 'unsaved' | 'restored' | 'restored-unsaved' | 'copied' | 'copy-fallback'>('saved')
const feedbackText = computed(() => ({
  saved: '',
  unsaved: t('偏好已应用于当前页面，浏览器存储不可用。', 'Preferences applied for this session. Browser storage is unavailable.'),
  restored: t('已恢复默认偏好。', 'Default preferences restored.'),
  'restored-unsaved': t('当前会话已恢复默认偏好。', 'Defaults restored for this session.'),
  copied: t('已复制当前项目的 JSON 偏好配置。', 'Preference JSON copied for this project.'),
  'copy-fallback': t('请复制下方当前项目的 JSON 偏好配置。', 'Copy the preference JSON below for this project.'),
})[feedback.value])

const tabs = computed(() => [
  { value: 'appearance', label: t('外观', 'Appearance') },
  { value: 'layout', label: t('布局', 'Layout') },
  { value: 'shortcuts', label: t('快捷键', 'Shortcuts') },
  { value: 'general', label: t('通用', 'General') },
] as const)

const copyOverrides = computed(() => ({
  ...getAppearanceOverrides(),
  ...(locale.value !== 'zh-CN' ? { locale: locale.value } : {}),
}))
const canCopy = computed(() => Object.keys(copyOverrides.value).length > 0)

watch(activeTab, () => {
  if (scroller.value) scroller.value.scrollTop = 0
})
watch(open, (isOpen) => {
  if (isOpen) return
  confirmingClear.value = false
  copiedText.value = ''
  feedback.value = 'saved'
})

function applyPreferences(patch: Partial<AppearancePreferences>) {
  feedback.value = setAppearancePreferences(patch) ? 'saved' : 'unsaved'
  copiedText.value = ''
}

function saveField(field: Field, value: FieldValue) {
  applyPreferences({ [field.key]: value })
}

function reset() {
  setLocale('zh-CN')
  feedback.value = resetAppearancePreferences() ? 'restored' : 'restored-unsaved'
  copiedText.value = ''
  confirmingClear.value = false
}

async function copyPreferences() {
  const json = JSON.stringify(copyOverrides.value, null, 2)
  try {
    await navigator.clipboard.writeText(json)
    copiedText.value = ''
    feedback.value = 'copied'
  } catch {
    copiedText.value = json
    feedback.value = 'copy-fallback'
    await nextTick()
    copyBox.value?.select()
  }
}

function clearCache() {
  open.value = false
  emit('clearCache')
}

function restoreFocus(event: Event) {
  const trigger = props.triggerId ? document.getElementById(props.triggerId) : null
  if (!trigger?.getClientRects().length) return
  event.preventDefault()
  trigger.focus({ preventScroll: true })
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="appearance-drawer" hide-close @close-auto-focus="restoreFocus">
      <header class="appearance-header">
        <span class="appearance-header-icon" aria-hidden="true"><SlidersHorizontal :size="20" :stroke-width="1.8" /></span>
        <div class="appearance-heading">
          <DialogTitle>{{ t('界面偏好', 'Preferences') }}</DialogTitle>
          <DialogDescription>{{ t('更改立即生效，并保存在当前浏览器。', 'Changes apply now and are saved in this browser.') }}</DialogDescription>
        </div>
        <div class="appearance-header-actions">
          <Button
            variant="ghost" size="icon" class="appearance-action" :aria-label="t('恢复默认偏好', 'Restore default preferences')"
            :title="t('恢复默认偏好', 'Restore default preferences')" :disabled="!canCopy" @click="reset"
          ><RotateCcw aria-hidden="true" /></Button>
          <Button
            variant="ghost" size="icon" class="appearance-action" :aria-label="t('固定偏好导航', 'Pin preference tabs')"
            :title="t('固定偏好导航', 'Pin preference tabs')" :aria-pressed="appearancePreferences.pinPreferenceTabs"
            @click="applyPreferences({ pinPreferenceTabs: !appearancePreferences.pinPreferenceTabs })"
          ><component :is="appearancePreferences.pinPreferenceTabs ? Pin : PinOff" aria-hidden="true" /></Button>
          <DialogClose as-child>
            <Button variant="ghost" size="icon" class="appearance-action" :aria-label="t('关闭界面偏好', 'Close preferences')"><X aria-hidden="true" /></Button>
          </DialogClose>
        </div>
      </header>

      <TabsRoot v-model="activeTab" class="appearance-tabs" activation-mode="manual">
        <div ref="scroller" class="appearance-body">
          <div class="appearance-tabs-bar" :class="{ 'appearance-tabs-pinned': appearancePreferences.pinPreferenceTabs }">
            <TabsList class="appearance-tabs-list" :aria-label="t('偏好分类', 'Preference categories')">
              <TabsTrigger v-for="tab in tabs" :key="tab.value" :value="tab.value" class="appearance-tab">{{ tab.label }}</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent v-for="tab in tabs" :key="tab.value" :value="tab.value" class="appearance-panel">
            <section v-for="group in appearanceSections[tab.value]" :key="group.key" class="appearance-section">
              <h3>{{ t(...group.title) }}</h3>
              <PreferenceWidgets
                v-if="group.key === 'widgets'" :widgets="appearancePreferences.widgets"
                @change="applyPreferences({ widgets: $event })"
              />
              <PreferenceControl
                v-if="group.key === 'general'" type="select" :label="t('语言', 'Language')" :value="locale"
                :options="languageOptions" @change="setLocale"
              />
              <template v-for="field in group.fields" :key="field.key">
                <PreferenceControl
                  v-if="!field.when || field.when()"
                  :type="field.type" :label="t(...field.label)" :value="appearancePreferences[field.key]"
                  :hint="field.hint ? t(...field.hint) : undefined"
                  :options="field.choices?.().map((choice) => ({ ...choice, label: t(...choice.label) }))"
                  :min="field.min" :max="field.max" :step="field.step" :max-length="field.maxLength" :disabled="field.disabled?.()"
                  :layout-preview="field.layoutPreview" @change="saveField(field, $event)"
                />
              </template>
            </section>
          </TabsContent>
        </div>
      </TabsRoot>

      <footer class="appearance-footer">
        <p v-if="feedbackText" class="appearance-feedback" role="status">{{ feedbackText }}</p>
        <textarea
          v-if="copiedText" ref="copyBox" class="appearance-copy" :value="copiedText" rows="4" readonly
          :aria-label="t('偏好配置', 'Preference configuration')"
        />
        <template v-if="confirmingClear">
          <p class="appearance-feedback">{{ t('将清除本地界面偏好和标签页缓存，并退出工作台。', 'Clear saved interface preferences and page tabs, then sign out of the workspace.') }}</p>
          <div class="appearance-footer-actions">
            <Button variant="outline" @click="confirmingClear = false">{{ t('取消', 'Cancel') }}</Button>
            <Button variant="destructive" @click="clearCache">{{ t('确认清除并退出', 'Clear and sign out') }}</Button>
          </div>
        </template>
        <div v-else class="appearance-footer-actions">
          <Button v-if="appearancePreferences.showCopyPreferences" :disabled="!canCopy" @click="copyPreferences">
            <Copy :size="15" aria-hidden="true" />{{ t('复制偏好', 'Copy preferences') }}
          </Button>
          <Button variant="outline" @click="confirmingClear = true">{{ t('清除缓存并退出', 'Clear cache and sign out') }}</Button>
        </div>
      </footer>
    </DialogContent>
  </Dialog>
</template>

<style>
.dialog-content.appearance-drawer {
  inset: 0 0 0 auto;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  width: min(100%, 29rem);
  height: 100dvh;
  max-height: none;
  padding: 0;
  overflow: hidden;
  transform: none;
  border-width: 0 0 0 1px;
  border-radius: 0;
  box-shadow: -16px 0 45px #0c102628;
}
</style>

<style scoped>
.appearance-header { display: flex; align-items: center; gap: 10px; padding: max(16px, env(safe-area-inset-top)) 17px 13px; border-bottom: 1px solid var(--border); }
.appearance-header-icon { display: grid; width: 39px; height: 39px; flex: none; place-items: center; border-radius: 10px; background: var(--secondary); color: var(--secondary-foreground); }
.appearance-heading { min-width: 0; flex: 1; }
.appearance-heading :deep(h2) { color: var(--foreground); font-size: 1.125rem; font-weight: 740; line-height: 1.35; }
.appearance-heading :deep(p) { margin-top: 3px; color: var(--muted-foreground); font-size: .75rem; line-height: 1.4; }
.appearance-header-actions { display: flex; flex: none; align-self: start; gap: 1px; }
.appearance-action { width: 33px; height: 36px; color: var(--muted-foreground); }
.appearance-action[aria-pressed="true"] { color: var(--primary); }
.appearance-tabs { display: flex; min-height: 0; flex-direction: column; }
.appearance-body { position: relative; min-height: 0; height: 100%; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.appearance-tabs-bar { padding: 12px 16px 9px; background: var(--popover); }
.appearance-tabs-pinned { position: sticky; z-index: 2; top: 0; }
.appearance-tabs-list { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; padding: 3px; border: 1px solid var(--border); border-radius: 10px; background: var(--muted); }
.appearance-tab { min-height: 35px; border-radius: 7px; padding: 4px 2px; color: var(--muted-foreground); font-size: .8125rem; text-align: center; }
.appearance-tab:hover { color: var(--foreground); }
.appearance-tab[data-state="active"] { background: var(--card); color: var(--accent-foreground); box-shadow: 0 1px 3px #111b321c; font-weight: 670; }
.appearance-panel { padding: 0 16px 18px; }
.appearance-section { margin-top: 9px; padding: 7px 12px 5px; border: 1px solid var(--border); border-radius: 11px; background: var(--card); }
.appearance-section h3 { margin: 4px 0 1px; color: var(--foreground); font-size: .9375rem; font-weight: 720; }
.appearance-footer { display: grid; gap: 7px; padding: 12px 16px max(12px, env(safe-area-inset-bottom)); border-top: 1px solid var(--border); }
.appearance-footer-actions { display: flex; justify-content: space-between; gap: 8px; }
.appearance-footer-actions button { flex: 1; min-width: 0; min-height: 39px; height: auto; padding: 7px 8px; white-space: normal; line-height: 1.3; }
.appearance-feedback { color: var(--muted-foreground); font-size: .8125rem; }
.appearance-copy { padding: 6px 8px; border: 1px solid var(--input); border-radius: 7px; background: var(--card); color: var(--foreground); font: .75rem monospace; resize: vertical; }
@media (max-width: 415px) {
  .appearance-header { padding-inline: 12px; }
  .appearance-header-icon { display: none; }
  .appearance-tabs-bar, .appearance-panel, .appearance-footer { padding-inline: 12px; }
}
@media (pointer: coarse) {
  .appearance-action, .appearance-tab, .appearance-footer-actions button { min-height: 42px; }
}
</style>
