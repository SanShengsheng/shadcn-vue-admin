<script setup lang="ts">
import { ArrowLeftToLine, ArrowRightToLine, CircleX, Ellipsis, ExternalLink, Maximize2, Minimize2, Pin, PinOff, RefreshCw, X } from 'lucide-vue-next'
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuRoot,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch, type Component } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { appearancePreferences } from '@/data/appearance'
import { locale, t } from '@/data/locale'
import { navigation } from '@/router'

type NavigationItem = (typeof navigation)[number]

interface WorkspaceTab {
  item: NavigationItem
  fullPath: string
  pinned: boolean
}

interface TabAction {
  key: string
  label: string
  icon: Component
  run: () => void
  disabled?: boolean
  divider?: boolean
}

const props = defineProps<{ maximized?: boolean }>()
const emit = defineEmits<{ refresh: []; maximize: [] }>()
const route = useRoute()
const router = useRouter()
const viewport = ref<HTMLElement>()
const storageKey = 'northstar.workspace.tabs'
const homeTab: WorkspaceTab = { item: navigation[0], fullPath: '/', pinned: true }
const byPath = new Map(navigation.map((item) => [item.path, item]))
const currentPath = computed(() => route.matched[route.matched.length - 1]?.path ?? route.path)
const saved = loadTabs()
const tabs = shallowRef(saved.tabs)
const history = shallowRef(saved.history)
const activeIndex = computed(() => tabs.value.findIndex(({ item }) => item.path === currentPath.value))
const activeActions = computed(() => getTabActions(tabs.value[activeIndex.value] ?? homeTab, activeIndex.value))
const maximizeLabel = computed(() => props.maximized ? t('还原内容区', 'Restore content area') : t('最大化内容区', 'Maximize content area'))
const draggedPath = ref<string>()
const contextPath = ref<string>()
let resizeObserver: ResizeObserver | undefined
let closing = false

function loadTabs(): { tabs: WorkspaceTab[]; history: string[] } {
  const tabs = [homeTab]
  const seen = new Set(['/'])
  try {
    if (!appearancePreferences.tabsPersist) return { tabs, history: [] }
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    const entries: unknown = Array.isArray(stored) ? stored : stored?.tabs
    if (!Array.isArray(entries)) return { tabs, history: [] }

    for (const entry of entries) {
      if (typeof entry?.path !== 'string' || seen.has(entry.path)) continue
      const item = byPath.get(entry.path)
      if (!item) continue

      const { fullPath } = entry
      const match = typeof fullPath === 'string' && (
        !fullPath.startsWith('//') && fullPath.split(/[?#]/, 1)[0].toLowerCase().replace(/\/+$/, '') === item.path
      )
      tabs.push({ item, fullPath: match ? fullPath : item.path, pinned: entry.pinned === true })
      seen.add(item.path)
    }
    const history = Array.isArray(stored?.history)
      ? [...new Set<string>(stored.history.filter((path: unknown) => typeof path === 'string' && seen.has(path)))]
      : []
    return { tabs, history }
  } catch {
    return { tabs, history: [] }
  }
}

function enforceTabLimit(open: WorkspaceTab[], path: string, count: number) {
  if (count === 0 || open.length <= count) return open
  const next = [...open]
  while (next.length > count) {
    const index = next.findIndex((tab) => !tab.pinned && tab.item.path !== path)
    if (index === -1) break
    next.splice(index, 1)
  }
  return next
}

watch([() => route.fullPath, () => appearancePreferences.tabsMaxCount], ([fullPath, maxCount]) => {
  const item = byPath.get(currentPath.value)
  if (!item) return
  let open = tabs.value
  const existing = open.find((tab) => tab.item.path === item.path)
  if (!existing) open = [...open, { item, fullPath, pinned: false }]
  else if (item.path !== '/' && existing.fullPath !== fullPath) {
    open = open.map((tab) => tab === existing ? { ...tab, fullPath } : tab)
  }
  tabs.value = enforceTabLimit(open, item.path, maxCount)
}, { immediate: true })

watch([currentPath, () => appearancePreferences.tabsMru], ([path, enabled]) => {
  if (!enabled) history.value = []
  else if (byPath.has(path)) history.value = [path, ...history.value.filter((entry) => entry !== path)]
}, { immediate: true })

watch([tabs, history, () => appearancePreferences.tabsPersist], ([openTabs, visitHistory, persist]) => {
  try {
    if (!persist) {
      localStorage.removeItem(storageKey)
      return
    }
    const entries = openTabs.slice(1).map(({ item, fullPath, pinned }) => ({ path: item.path, fullPath, pinned }))
    const openPaths = new Set(openTabs.map(({ item }) => item.path))
    localStorage.setItem(storageKey, JSON.stringify({ tabs: entries, history: visitHistory.filter((path) => openPaths.has(path)) }))
  } catch {
    // Tab navigation remains available for this session.
  }
}, { flush: 'post', immediate: true })

function setTabs(kept: WorkspaceTab[]) {
  tabs.value = kept
  const paths = new Set(kept.map(({ item }) => item.path))
  history.value = history.value.filter((path) => paths.has(path))
}

async function keepTabs(keep: (tab: WorkspaceTab, index: number) => boolean) {
  if (closing) return
  const kept = tabs.value.filter((tab, index) => tab.pinned || keep(tab, index))
  if (kept.length === tabs.value.length) return

  if (kept.some(({ item }) => item.path === currentPath.value)) {
    setTabs(kept)
    return
  }

  const keptPaths = new Set(kept.map(({ item }) => item.path))
  const recentPath = appearancePreferences.tabsMru ? history.value.find((path) => keptPaths.has(path)) : undefined
  const recent = kept.find(({ item }) => item.path === recentPath)
  const neighbor = tabs.value.slice(activeIndex.value + 1).find(({ item }) => keptPaths.has(item.path))
  const target = recent ?? neighbor ?? kept[kept.length - 1]

  closing = true
  try {
    await router.replace(target.fullPath)
    if (currentPath.value === target.item.path) setTabs(tabs.value.filter(({ item }) => keptPaths.has(item.path)))
  } finally {
    closing = false
  }
}

async function closeTab(tab: WorkspaceTab, event?: MouseEvent) {
  if (tab.pinned) return
  const button = event?.currentTarget
  const wasFocused = document.activeElement === button
  await keepTabs(({ item }) => item.path !== tab.item.path)
  if (wasFocused && button instanceof HTMLElement && !button.isConnected) {
    await nextTick()
    viewport.value?.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true })
  }
}

function middleClick(tab: WorkspaceTab, event: MouseEvent) {
  if (event.button !== 1 || !appearancePreferences.tabsMiddleClick) return
  event.preventDefault()
  void closeTab(tab, event)
}

function togglePin(tab: WorkspaceTab) {
  if (tab.item.path === '/') return
  const updated = tabs.value.filter(({ item }) => item.path !== tab.item.path)
  const boundary = updated.findIndex((item) => !item.pinned)
  updated.splice(boundary === -1 ? updated.length : boundary, 0, { ...tab, pinned: !tab.pinned })
  setTabs(enforceTabLimit(updated, currentPath.value, appearancePreferences.tabsMaxCount))
}

function moveTab(from: number, to: number) {
  const tab = tabs.value[from]
  const target = tabs.value[to]
  if (!appearancePreferences.tabsDraggable || from < 1 || to < 1 || !tab || !target || tab.pinned !== target.pinned || from === to) return
  const next = [...tabs.value]
  next.splice(from, 1)
  next.splice(to, 0, tab)
  tabs.value = next
}

function onTabKey(tab: WorkspaceTab, index: number, event: KeyboardEvent) {
  if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
    event.preventDefault()
    contextPath.value = tab.item.path
    return
  }
  if (!appearancePreferences.tabsDraggable || !event.altKey || !event.shiftKey) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    moveTab(index, index + (event.key === 'ArrowLeft' ? -1 : 1))
  }
}

function setContextMenu(path: string, open: boolean) {
  if (open) contextPath.value = path
  else if (contextPath.value === path) contextPath.value = undefined
}

function startDrag(tab: WorkspaceTab, event: DragEvent) {
  if (!appearancePreferences.tabsDraggable || tab.item.path === '/' || !event.dataTransfer) return
  draggedPath.value = tab.item.path
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', tab.item.path)
}

function allowDrop(tab: WorkspaceTab, event: DragEvent) {
  const dragging = tabs.value.find(({ item }) => item.path === draggedPath.value)
  if (!appearancePreferences.tabsDraggable || !dragging || dragging.pinned !== tab.pinned || tab.item.path === '/') return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
}

function dropTab(index: number, event: DragEvent) {
  if (!draggedPath.value) return
  event.preventDefault()
  moveTab(tabs.value.findIndex(({ item }) => item.path === draggedPath.value), index)
  draggedPath.value = undefined
}

function getTabActions(tab: WorkspaceTab, index: number): TabAction[] {
  return [
    { key: 'close', label: t('关闭标签', 'Close tab'), icon: X, disabled: tab.pinned, run: () => void closeTab(tab) },
    { key: 'pin', label: tab.pinned ? t('取消固定', 'Unpin tab') : t('固定标签', 'Pin tab'), icon: tab.pinned ? PinOff : Pin, disabled: tab.item.path === '/', run: () => togglePin(tab) },
    { key: 'maximize', label: maximizeLabel.value, icon: props.maximized ? Minimize2 : Maximize2, run: () => void maximizeTab(tab) },
    { key: 'refresh', label: t('刷新当前页', 'Reload current page'), icon: RefreshCw, disabled: index !== activeIndex.value, run: () => emit('refresh') },
    { key: 'new-window', label: t('在新窗口打开', 'Open in new window'), icon: ExternalLink, run: () => window.open(router.resolve(tab.fullPath).href, '_blank', 'noopener,noreferrer') },
    { key: 'left', label: t('关闭左侧标签', 'Close tabs to the left'), icon: ArrowLeftToLine, divider: true, disabled: !tabs.value.some((item, position) => !item.pinned && position < index), run: () => void keepTabs((_, position) => position >= index) },
    { key: 'right', label: t('关闭右侧标签', 'Close tabs to the right'), icon: ArrowRightToLine, disabled: !tabs.value.some((item, position) => !item.pinned && position > index), run: () => void keepTabs((_, position) => position <= index) },
    { key: 'others', label: t('关闭其他标签', 'Close other tabs'), icon: X, disabled: !tabs.value.some((item, position) => !item.pinned && position !== index), run: () => void keepTabs((_, position) => position === index) },
    { key: 'all', label: t('关闭全部标签', 'Close all tabs'), icon: CircleX, disabled: tabs.value.every((item) => item.pinned), run: () => void keepTabs(() => false) },
  ]
}

async function maximizeTab(tab: WorkspaceTab) {
  if (!props.maximized && currentPath.value !== tab.item.path) {
    await router.push(tab.fullPath)
    if (currentPath.value !== tab.item.path) return
  }
  emit('maximize')
}

function revealActiveTab() {
  const scroller = viewport.value
  const activeTab = scroller?.querySelector<HTMLElement>('.workspace-tab-active')
  if (!scroller || !activeTab) return
  const bounds = scroller.getBoundingClientRect()
  const activeBounds = activeTab.getBoundingClientRect()
  if (activeBounds.left < bounds.left) scroller.scrollLeft += activeBounds.left - bounds.left - 2
  else if (activeBounds.right > bounds.right) scroller.scrollLeft += activeBounds.right - bounds.right + 2
}

function scrollTabs(event: WheelEvent) {
  const scroller = viewport.value
  if (!appearancePreferences.tabsWheel || !scroller || event.deltaX || !event.deltaY || event.ctrlKey) return
  const maxScroll = scroller.scrollWidth - scroller.clientWidth
  const hasSpace = event.deltaY < 0 ? scroller.scrollLeft > 0 : scroller.scrollLeft < maxScroll - 1
  if (!hasSpace) return
  event.preventDefault()
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientWidth : 1
  scroller.scrollLeft += event.deltaY * unit
}

watch([currentPath, tabs, locale, () => appearancePreferences.tabsIcons, () => appearancePreferences.tabsStyle], revealActiveTab, { flush: 'post' })
onMounted(() => {
  revealActiveTab()
  if (!viewport.value) return
  resizeObserver = new ResizeObserver(revealActiveTab)
  resizeObserver.observe(viewport.value)
})
onUnmounted(() => resizeObserver?.disconnect())
</script>

<template>
  <nav class="workspace-tabs" :data-tab-style="appearancePreferences.tabsStyle" :aria-label="t('工作标签页', 'Workspace tabs')">
    <div ref="viewport" class="workspace-tabs-viewport" @wheel="scrollTabs">
      <ul class="workspace-tab-list">
        <ContextMenuRoot
          v-for="(tab, index) in tabs" :key="tab.item.path"
          :open="contextPath === tab.item.path" @update:open="setContextMenu(tab.item.path, $event)"
        >
          <ContextMenuTrigger as-child>
            <li
              class="workspace-tab"
              :class="{ 'workspace-tab-active': tab.item.path === currentPath, 'workspace-tab-dragging': tab.item.path === draggedPath }"
              :draggable="appearancePreferences.tabsDraggable && index > 0"
              @dragstart="startDrag(tab, $event)" @dragend="draggedPath = undefined"
              @dragover="allowDrop(tab, $event)" @drop="dropTab(index, $event)"
              @auxclick="middleClick(tab, $event)"
            >
              <RouterLink
                :to="tab.fullPath" class="workspace-tab-link" :title="t(tab.item.label, tab.item.labelEn)"
                draggable="false" :aria-keyshortcuts="appearancePreferences.tabsDraggable && index > 0 ? 'Shift+F10 Alt+Shift+ArrowLeft Alt+Shift+ArrowRight' : 'Shift+F10'"
                @keydown="onTabKey(tab, index, $event)"
              >
                <component v-if="appearancePreferences.tabsIcons" :is="tab.item.icon" :size="15" :stroke-width="1.85" aria-hidden="true" />
                <span>{{ t(tab.item.label, tab.item.labelEn) }}</span>
              </RouterLink>
              <button
                v-if="index > 0 && !tab.pinned"
                class="workspace-tab-close"
                type="button"
                :aria-label="t('关闭' + tab.item.label + '标签', 'Close ' + tab.item.labelEn + ' tab')"
                @click="closeTab(tab, $event)"
              >
                <X :size="14" aria-hidden="true" />
              </button>
              <Pin v-else-if="index > 0" class="workspace-tab-pinned" :size="13" aria-hidden="true" />
            </li>
          </ContextMenuTrigger>
          <ContextMenuPortal>
            <ContextMenuContent class="menu-content workspace-tab-menu" :collision-padding="12">
              <template v-for="action in getTabActions(tab, index)" :key="action.key">
                <ContextMenuSeparator v-if="action.divider" class="menu-divider" />
                <ContextMenuItem class="menu-item" :disabled="action.disabled" @select="action.run">
                  <component :is="action.icon" :size="15" aria-hidden="true" />{{ action.label }}
                </ContextMenuItem>
              </template>
            </ContextMenuContent>
          </ContextMenuPortal>
        </ContextMenuRoot>
      </ul>
    </div>

    <div class="workspace-tab-actions">
      <DropdownMenuRoot v-if="appearancePreferences.tabsMore">
        <DropdownMenuTrigger class="workspace-tab-options" :aria-label="t('标签页操作', 'Tab actions')" :title="t('标签页操作', 'Tab actions')">
          <Ellipsis :size="19" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent class="menu-content workspace-tab-menu" align="end" :side-offset="8" :collision-padding="12">
            <template v-for="action in activeActions" :key="action.key">
              <DropdownMenuSeparator v-if="action.divider" class="menu-divider" />
              <DropdownMenuItem class="menu-item" :disabled="action.disabled" @select="action.run">
                <component :is="action.icon" :size="15" aria-hidden="true" />{{ action.label }}
              </DropdownMenuItem>
            </template>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
      <button type="button" class="workspace-tab-options" :aria-label="t('刷新当前页', 'Reload current page')" :title="t('刷新当前页', 'Reload current page')" @click="emit('refresh')">
        <RefreshCw :size="15" aria-hidden="true" />
      </button>
      <button v-if="appearancePreferences.tabsMaximize || props.maximized" type="button" class="workspace-tab-options" :aria-label="maximizeLabel" :title="maximizeLabel" @click="emit('maximize')">
        <component :is="props.maximized ? Minimize2 : Maximize2" :size="16" aria-hidden="true" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.workspace-tabs {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  min-width: 0;
  gap: 9px;
  padding-inline: var(--workspace-gutter, 24px);
  border-bottom: 1px solid var(--border);
  background: var(--card);
}

.workspace-tabs-viewport {
  min-width: 0;
  overflow: auto hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
  overscroll-behavior-inline: contain;
}

.workspace-tab-list {
  display: flex;
  width: max-content;
  min-height: 44px;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 4px 2px;
  list-style: none;
}

.workspace-tab {
  display: flex;
  min-height: 33px;
  flex: none;
  align-items: center;
  gap: 1px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--muted-foreground);
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.workspace-tab:hover { background: var(--muted); color: var(--foreground); }
.workspace-tab-active, .workspace-tab-active:hover {
  border-color: color-mix(in srgb, var(--primary) 17%, transparent);
  background: var(--accent);
  color: var(--accent-foreground, var(--primary));
}
.workspace-tab-dragging { opacity: .48; }
.workspace-tab-pinned { flex: none; margin-inline-end: 8px; }

[data-tab-style="chrome"] .workspace-tab-list { align-items: flex-end; padding-bottom: 0; gap: 2px; }
[data-tab-style="chrome"] .workspace-tab { border-radius: 10px 10px 0 0; }
[data-tab-style="chrome"] .workspace-tab-active { border-bottom-color: var(--accent); }
[data-tab-style="card"] .workspace-tab { border-color: var(--border); }
[data-tab-style="card"] .workspace-tab-active { border-color: color-mix(in srgb, var(--primary) 38%, var(--border)); }
[data-tab-style="plain"] .workspace-tab { border-color: transparent; border-radius: 0; }
[data-tab-style="plain"] .workspace-tab-active { border-bottom: 2px solid var(--primary); background: transparent; }
[data-tab-style="brisk"] .workspace-tab { border-radius: 999px; }
[data-tab-style="brisk"] .workspace-tab-active { border-color: transparent; }

.workspace-tab-link {
  display: flex;
  min-height: 31px;
  max-width: 168px;
  align-items: center;
  gap: 6px;
  padding-inline: 9px;
  border-radius: 7px;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.2;
}

.workspace-tab-link:not(:last-child) { padding-inline-end: 2px; }
.workspace-tab-link svg { flex: none; }
.workspace-tab-link span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.workspace-tab-close, .workspace-tab-options {
  display: grid;
  width: 28px;
  height: 28px;
  flex: none;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
}

.workspace-tab-close:hover { background: color-mix(in srgb, currentColor 12%, transparent); }
.workspace-tab-actions { display: flex; align-items: center; gap: 2px; padding-inline-start: 8px; border-inline-start: 1px solid var(--border); color: var(--muted-foreground); }
.workspace-tab-options { width: 33px; height: 33px; }
.workspace-tab-options:hover, .workspace-tab-options[data-state="open"] { background: var(--muted); color: var(--foreground); }
.workspace-tab-link:focus-visible, .workspace-tab-close:focus-visible, .workspace-tab-options:focus-visible { outline-offset: -2px; }

:global(.workspace-tab-menu .menu-item[data-disabled]) {
  opacity: .45;
  pointer-events: none;
}

@media (max-width: 1099px) {
  .workspace-tabs { padding-inline: var(--workspace-gutter, 16px); }
}

@media (max-width: 767px), (pointer: coarse) {
  .workspace-tab-list { min-height: 48px; }
  .workspace-tab-link { min-height: 39px; }
  .workspace-tab-close, .workspace-tab-options { width: 38px; height: 38px; }
}

@media (max-width: 767px) {
  .workspace-tabs { gap: 4px; padding-inline: max(10px, env(safe-area-inset-left)) max(10px, env(safe-area-inset-right)); }
  .workspace-tab-actions { padding-inline-start: 4px; }
  .workspace-tab-close { width: 34px; }
}
</style>
