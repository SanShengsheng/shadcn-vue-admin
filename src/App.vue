<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId, watch, watchEffect } from 'vue'
import { isNavigationFailure, NavigationFailureType, RouterLink, RouterView, useRoute, useRouter, type RouteLocationNormalized } from 'vue-router'
import {
  Bell, Check, ChevronDown, ChevronRight, CircleHelp, Command, Globe, Languages, LoaderCircle, LockKeyhole, LogOut, Maximize, Menu, Minimize, Moon,
  Package, PanelLeftClose, PanelLeftOpen, RefreshCw, Search, Settings2, ShoppingBag, SlidersHorizontal, Sun, X,
} from 'lucide-vue-next'
import {
  DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuRoot, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from 'reka-ui'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopNavigation from '@/components/layout/AppTopNavigation.vue'
import AppBreadcrumb from '@/components/layout/AppBreadcrumb.vue'
import { useNavigationLayout } from '@/components/layout/useNavigationLayout'
import AppearanceDrawer from '@/components/layout/AppearanceDrawer.vue'
import WorkspaceTabs from '@/components/layout/WorkspaceTabs.vue'
import WorkspaceFooter from '@/components/layout/WorkspaceFooter.vue'
import WorkspaceSession from '@/components/layout/WorkspaceSession.vue'
import { accentOptions, appearancePreferences, setAppearancePreferences, timezoneOptions, type WidgetId } from '@/data/appearance'
import { appName } from '@/data/branding'
import { languageOptions, locale, setLocale, t } from '@/data/locale'
import { navigation } from '@/data/navigation'
import { workspacePreferences, workspaceTimezones } from '@/data/preferences'
import { createPaletteTransition } from '@/lib/paletteTransition'
import { useReleaseCheck } from '@/lib/useReleaseCheck'

const router = useRouter()
const route = useRoute()
const drawerOpen = ref(false)
const navLauncher = ref<HTMLElement>()
const {
  collapsed, compact, hover, headerShown, hasHorizontalNav, columnMode, split, rootKey, sidebarGroups,
  secondaryGroups, selectedRail, showDesktopSidebar, showSecondary, sidebarAcrossHeader, menuInDrawer,
  canResizeSidebar, shellStyle, selectRoot, selectRail, previewRail, selectSidebarTab, pinSidebar,
  stopSidebarPreview, dragWidth, startSidebarDrag, dragSidebar, finishSidebarDrag, resizeSidebarWithKey,
  scrolledHeader, chrome,
} = useNavigationLayout()
const searchOpen = ref(false)
const searchText = ref('')
const searchInput = ref<HTMLInputElement>()
const mainContent = ref<HTMLElement>()
const notificationOpen = ref(false)
const timezoneOpen = ref(false)
const helpOpen = ref(false)
const profileTriggerId = useId()
const preferencesTriggerId = useId()
const appearanceOpen = ref(false)
const pageVersion = ref(0)
const maximized = ref(false)
const session = ref<InstanceType<typeof WorkspaceSession>>()
const sessionMode = ref<'active' | 'locked' | 'signed-out'>('active')
const routePending = ref(false)
const { updateAvailable, dismissUpdate } = useReleaseCheck()
const now = ref(new Date())
let clock: number | undefined
let toolbarFocus: HTMLElement | null = null
let pendingRoute: RouteLocationNormalized | undefined
const systemColorScheme = window.matchMedia('(prefers-color-scheme: dark)')
const systemDark = ref(systemColorScheme.matches)
const effectiveTheme = computed(() => appearancePreferences.theme === 'system'
  ? systemDark.value ? 'dark' : 'light'
  : appearancePreferences.theme)
const canFullscreen = document.fullscreenEnabled
const fullscreen = ref(Boolean(document.fullscreenElement))
const fullscreenFailed = ref(false)
const brandLogo = `${import.meta.env.BASE_URL}favicon.svg`
const usesCommandKey = /mac/i.test(navigator.platform)

const root = document.documentElement
const paletteTransition = createPaletteTransition(root)
let paletteInitialized = false

function applyPalette() {
  root.dataset.theme = effectiveTheme.value
  const accent = appearancePreferences.accent
  root.dataset.accent = accent
  const color = accent === 'custom' ? appearancePreferences.customAccent : accentOptions.find(option => option.value === accent)?.color
  for (const token of ['--brand-light', '--brand-dark', '--primary-action', '--primary-foreground']) root.style.removeProperty(token)
  if (color && !['default', 'blue', 'teal'].includes(accent)) {
    const [r, g, b] = [1, 3, 5].map(i => {
      const channel = Number.parseInt(color.slice(i, i + 2), 16) / 255
      return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)
    })
    root.style.setProperty('--brand-light', `color-mix(in srgb, ${color} 88%, black)`)
    root.style.setProperty('--brand-dark', `color-mix(in srgb, ${color} 60%, white)`)
    root.style.setProperty('--primary-action', color)
    root.style.setProperty('--primary-foreground', r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#121822' : '#fff')
  }
}

watch(() => appearancePreferences.motion, (enabled) => {
  root.dataset.motion = enabled ? 'on' : 'off'
  if (!enabled) paletteTransition.run(applyPalette, false)
}, { immediate: true, flush: 'sync' })

watch([effectiveTheme, () => appearancePreferences.accent, () => appearancePreferences.customAccent], () => {
  paletteTransition.run(applyPalette, paletteInitialized && appearancePreferences.motion)
  paletteInitialized = true
}, { immediate: true })

watchEffect(() => {
  const prefs = appearancePreferences
  root.dataset.semiDarkSidebar = String(prefs.semiDarkSidebar)
  root.dataset.semiDarkSubSidebar = String(prefs.semiDarkSubSidebar)
  root.dataset.semiDarkHeader = String(prefs.semiDarkHeader)
  root.dataset.colorWeak = String(prefs.colorWeak)
  root.dataset.grayscale = String(prefs.grayscale)
  root.style.setProperty('--radius', `${prefs.radius}rem`)
  root.style.setProperty('--content-max-width', `${prefs.contentMaxWidth}px`)
  root.style.fontSize = `${prefs.fontSize}px`
})

const watermark = computed(() => {
  if (!appearancePreferences.watermark) return ''
  const label = appearancePreferences.watermarkText.trim() || appName
  const canvas = document.createElement('canvas')
  canvas.width = 230
  canvas.height = 125
  const context = canvas.getContext('2d')
  if (!context) return ''
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate(-Math.PI / 9)
  context.font = '600 15px system-ui, sans-serif'
  context.fillStyle = effectiveTheme.value === 'dark' ? 'rgba(240,246,255,.14)' : 'rgba(26,38,65,.13)'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(label, 0, 0, 190)
  return `url(${canvas.toDataURL()})`
})

function updateSystemTheme(event: MediaQueryListEvent) {
  systemDark.value = event.matches
}

function updateFullscreen() {
  fullscreen.value = Boolean(document.fullscreenElement)
  fullscreenFailed.value = false
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    fullscreenFailed.value = true
  }
}

function refreshPage() {
  pageVersion.value += 1
}

function reloadRelease() {
  window.location.reload()
}

const transitions = {
  fade: 'none',
  'fade-slide': 'translateX(16px)',
  'fade-up': 'translateY(12px)',
  'fade-down': 'translateY(-12px)',
}

const removeBeforeRoute = router.beforeEach((to) => {
  pendingRoute = to
  routePending.value = true
})

function finishRoute(to: RouteLocationNormalized, replacesPending = false) {
  if (to !== pendingRoute && !replacesPending) return
  pendingRoute = undefined
  routePending.value = false
}

watch(router.currentRoute, (to) => finishRoute(to), { flush: 'sync' })
const removeAfterRoute = router.afterEach((to, _from, failure) => {
  // Returning to the current page cancels pending navigation without starting a new guard.
  finishRoute(to, isNavigationFailure(failure, NavigationFailureType.duplicated))
})
const removeRouteError = router.onError((_error, to) => finishRoute(to))

const notices = computed(() => [
  {
    id: 'orders', path: '/orders', icon: ShoppingBag, preference: 'orderAlerts',
    title: t('收到新订单', 'New order received'),
    description: t('可在订单管理中查看最新的待处理订单。', 'View the latest pending orders in Orders.'),
    time: t('5 分钟前', '5 minutes ago'),
  },
  {
    id: 'products', path: '/products', icon: Package, preference: 'stockAlerts',
    title: t('库存提醒', 'Inventory alert'),
    description: t('检查低库存商品并安排补货。', 'Review products with low stock and arrange restocking.'),
    time: t('1 小时前', '1 hour ago'),
  },
] as const)
const visibleNotices = computed(() => notices.value.filter((notice) => workspacePreferences[notice.preference]))
const readNotices = ref<string[]>([])
try {
  const stored: unknown = JSON.parse(localStorage.getItem('northstar-notices') ?? '[]')
  if (Array.isArray(stored)) readNotices.value = stored.filter((entry): entry is string => typeof entry === 'string')
} catch {
  // Notifications are still usable when browser storage is unavailable.
}
const unread = computed(() => visibleNotices.value.some((item) => !readNotices.value.includes(item.id)))
const pageLabel = computed(() => t(String(route.meta.label ?? '经营概览'), String(route.meta.labelEn ?? 'Dashboard')))
const matchingPages = computed(() => navigation.filter((item) => (
  `${item.label} ${item.labelEn} ${item.key}`.toLowerCase().includes(searchText.value.trim().toLowerCase())
)))
const recordSections = navigation.filter((item) => ['orders', 'products', 'customers'].some((key) => key === item.key))
const sidebarToggleLabel = computed(() => collapsed.value
  ? t('展开侧边栏', 'Expand sidebar') : t('折叠侧边栏', 'Collapse sidebar'))
const fullscreenLabel = computed(() => fullscreen.value ? t('退出全屏', 'Exit fullscreen') : t('进入全屏', 'Enter fullscreen'))
const themeToggleLabel = computed(() => effectiveTheme.value === 'dark'
  ? t('切换到浅色', 'Switch to light mode') : t('切换到深色', 'Switch to dark mode'))
const profileName = computed(() => t('林若安', 'Lin Ruo’an'))
const widgetLabels = computed<Record<WidgetId, string>>(() => ({
  search: t('全局搜索', 'Global search'), preferences: t('界面偏好', 'Appearance'), theme: themeToggleLabel.value,
  language: t('切换语言', 'Change language'), timezone: t('切换时区', 'Change time zone'),
  fullscreen: fullscreenLabel.value, refresh: t('刷新当前页', 'Reload current page'),
  notifications: unread.value ? t('通知，有未读消息', 'Notifications, unread messages') : t('通知', 'Notifications'),
  lock: t('锁定工作台', 'Lock workspace'), logout: t('退出登录', 'Sign out'),
}))
const widgetIcons = computed(() => ({
  search: Search, preferences: SlidersHorizontal, theme: effectiveTheme.value === 'dark' ? Sun : Moon,
  language: Languages, timezone: Globe, fullscreen: fullscreen.value ? Minimize : Maximize,
  refresh: RefreshCw, notifications: Bell, lock: LockKeyhole, logout: LogOut,
}))
const availableWidgets = computed(() => appearancePreferences.widgets.filter(widget => widget.id !== 'fullscreen' || canFullscreen))
const headerWidgets = computed(() => availableWidgets.value.filter(widget => widget.position === 'header' || widget.position === 'auto'))
const profileWidgets = computed(() => availableWidgets.value.filter(widget => widget.position === 'profile'))
const preferencesPosition = computed(() => appearancePreferences.widgets.find(widget => widget.id === 'preferences')?.position)
const showFloatingPreferences = computed(() => !maximized.value && (preferencesPosition.value === 'floating'
  || (!headerShown.value && preferencesPosition.value !== 'hidden')
  || (preferencesPosition.value === 'hidden' && appearancePreferences.layout === 'content-only')))
const showRecoveryButton = computed(() => route.name === 'settings' && preferencesPosition.value === 'hidden' && !showFloatingPreferences.value)
const timezoneTime = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short', timeZone: appearancePreferences.timezone }).format(now.value))

function timezoneLabel(zone: string) {
  const option = workspaceTimezones.find(choice => choice.value === zone)
  return option ? t(option.label, option.labelEn) : zone.replaceAll('_', ' ')
}

function rememberToolbarFocus(fromProfile: boolean) {
  const target = fromProfile ? document.getElementById(profileTriggerId) : document.activeElement
  toolbarFocus = target instanceof HTMLElement ? target : null
}

function restoreToolbarFocus(event: Event) {
  if (toolbarFocus?.isConnected) {
    event.preventDefault()
    toolbarFocus.focus({ preventScroll: true })
  }
}

function activateWidget(id: WidgetId, fromProfile = false) {
  rememberToolbarFocus(fromProfile)
  switch (id) {
    case 'preferences': appearanceOpen.value = true; break
    case 'search': searchOpen.value = true; break
    case 'timezone': now.value = new Date(); timezoneOpen.value = true; break
    case 'notifications': notificationOpen.value = true; break
    case 'refresh': refreshPage(); break
    case 'fullscreen': void toggleFullscreen(); break
    case 'theme': setAppearancePreferences({ theme: effectiveTheme.value === 'dark' ? 'light' : 'dark' }); break
    case 'lock': case 'logout': session.value?.request(id, toolbarFocus); break
  }
}

function clearWorkspaceCache() {
  try {
    for (const key of ['northstar.appearance', 'northstar.workspace.tabs', 'northstar-notices']) localStorage.removeItem(key)
  } catch {
    // Sign-out still works when browser storage is unavailable.
  }
  appearanceOpen.value = false
  session.value?.signOut()
  window.location.reload()
}

watchEffect(() => {
  root.lang = locale.value
  document.title = appearancePreferences.dynamicTitle ? `${pageLabel.value} · ${appName}` : appName
  document.querySelector('meta[name="description"]')?.setAttribute('content', t(
    '基于 shadcn-vue 的中英双语后台管理模板。',
    'A bilingual admin dashboard template built with shadcn-vue.',
  ))
})

function markRead(ids: string[]) {
  readNotices.value = [...new Set([...readNotices.value, ...ids])]
  try {
    localStorage.setItem('northstar-notices', JSON.stringify(readNotices.value))
  } catch {
    // Read state remains active for the current session.
  }
}

function searchIn(path: string) {
  const query = searchText.value.trim()
  searchOpen.value = false
  void router.push({ path, ...(query ? { query: { q: query } } : {}) })
}

function openPage(path: string) {
  searchOpen.value = false
  void router.push(path)
}

function submitSearch() {
  const match = matchingPages.value[0]
  if (match) openPage(match.path)
  else if (searchText.value.trim()) searchIn('/orders')
}

function onShortcut(event: KeyboardEvent) {
  if (!appearancePreferences.shortcuts || sessionMode.value !== 'active' || event.repeat || event.defaultPrevented) return
  const key = event.key.toLowerCase()
  if ((event.ctrlKey || event.metaKey) && key === 'k' && appearancePreferences.shortcutSearch && !appearanceOpen.value && !helpOpen.value) {
    event.preventDefault()
    drawerOpen.value = false
    activateWidget('search')
  }
  if (event.altKey && (key === 'q' && appearancePreferences.shortcutLogout || key === 'l' && appearancePreferences.shortcutLock)) {
    event.preventDefault()
    appearanceOpen.value = false
    drawerOpen.value = false
    searchOpen.value = false
    helpOpen.value = false
    notificationOpen.value = false
    timezoneOpen.value = false
    session.value?.request(key === 'q' ? 'logout' : 'lock')
  }
}

function closeDrawerOnWideScreen(event: MediaQueryListEvent) {
  if (event.matches) drawerOpen.value = false
}

function restoreProfileFocus(event: Event) {
  event.preventDefault()
  document.getElementById(profileTriggerId)?.focus({ preventScroll: true })
}

function restoreNavigationFocus(event: Event) {
  if (!headerShown.value && navLauncher.value) {
    event.preventDefault()
    navLauncher.value.focus({ preventScroll: true })
  }
}

let wideScreen: MediaQueryList | undefined
onMounted(() => {
  clock = window.setInterval(() => { if (timezoneOpen.value) now.value = new Date() }, 1000 * 15)
  window.addEventListener('keydown', onShortcut)
  systemColorScheme.addEventListener('change', updateSystemTheme)
  document.addEventListener('fullscreenchange', updateFullscreen)
  wideScreen = window.matchMedia('(min-width: 768px)')
  wideScreen.addEventListener('change', closeDrawerOnWideScreen)
})
onUnmounted(() => {
  if (clock !== undefined) window.clearInterval(clock)
  removeBeforeRoute()
  removeAfterRoute()
  removeRouteError()
  window.removeEventListener('keydown', onShortcut)
  systemColorScheme.removeEventListener('change', updateSystemTheme)
  document.removeEventListener('fullscreenchange', updateFullscreen)
  wideScreen?.removeEventListener('change', closeDrawerOnWideScreen)
  paletteTransition.cancel()
})
watch(searchOpen, (value) => {
  if (!value) searchText.value = ''
})
watch(() => route.path, () => {
  drawerOpen.value = false
  window.scrollTo({ top: 0, behavior: 'instant' })
})

watch(() => appearancePreferences.showTabs && appearancePreferences.tabsMaximize, (enabled) => { if (!enabled) maximized.value = false })

watch([() => route.path, () => route.name, mainContent, pageVersion, () => appearancePreferences.motion], (_, __, onCleanup) => {
  const page = mainContent.value?.querySelector(':scope > .route-page')
  if (!page || !appearancePreferences.motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const animation = page.animate(
    [{ opacity: 0.35, transform: transitions[appearancePreferences.transition] }, { opacity: 1, transform: 'none' }],
    { duration: 210, easing: getComputedStyle(page).getPropertyValue('--motion-enter-ease').trim() },
  )
  onCleanup(() => animation.cancel())
}, { flush: 'post' })
</script>

<template>
  <a v-if="sessionMode === 'active'" href="#main-content" class="skip-link" @click.prevent="mainContent?.focus()">{{ t('跳至主要内容', 'Skip to main content') }}</a>
  <div v-show="sessionMode === 'active'" class="app-shell" :data-maximized="maximized" :data-layout="appearancePreferences.layout" :data-content-width="appearancePreferences.contentWidth"
    :data-header-mode="appearancePreferences.headerMode" :data-header-scrolled="scrolledHeader" :data-header-across="sidebarAcrossHeader"
    :data-nav-style="appearancePreferences.navStyle" :style="shellStyle">
    <aside v-if="showDesktopSidebar" class="desktop-sidebar" :data-collapsed="collapsed" :data-compact="compact"
      @pointerenter="$event.pointerType === 'mouse' && (hover = true)" @pointerleave="stopSidebarPreview">
      <div class="sidebar-panels">
        <AppSidebar desktop :groups="sidebarGroups" :compact="compact" :rail="columnMode" :no-brand="sidebarAcrossHeader"
          :selected-key="selectedRail?.key" :collapsed="collapsed" :collapse-control="!headerShown && appearancePreferences.sidebarCollapseButton"
          @select-branch="selectRail" @preview-branch="previewRail" @collapse="selectSidebarTab" @pin="pinSidebar" />
        <AppSidebar v-if="showSecondary" secondary :groups="secondaryGroups" />
      </div>
      <div v-if="canResizeSidebar" class="sidebar-resize" role="separator" tabindex="0" aria-orientation="vertical"
        :aria-label="t('调整侧边栏宽度', 'Resize sidebar')" :aria-valuemin="160" :aria-valuemax="320"
        :aria-valuenow="dragWidth ?? appearancePreferences.sidebarWidth"
        @pointerdown="startSidebarDrag" @pointermove="dragSidebar" @pointerup="finishSidebarDrag(true)"
        @pointercancel="finishSidebarDrag(false)" @lostpointercapture="finishSidebarDrag(false)" @keydown="resizeSidebarWithKey" />
    </aside>
    <div class="app-main">
      <div ref="chrome" class="app-chrome">
      <header v-show="headerShown" class="app-header">
        <div class="header-left">
          <Dialog v-model:open="drawerOpen">
            <DialogTrigger as-child>
              <Button v-if="menuInDrawer" variant="ghost" size="icon" class="mobile-menu header-icon" :aria-label="t('打开主导航', 'Open main navigation')"><Menu :size="22" /></Button>
            </DialogTrigger>
            <DialogContent class="mobile-drawer" hide-close @close-auto-focus="restoreNavigationFocus">
              <DialogTitle class="sr-only">{{ t('主导航', 'Main navigation') }}</DialogTitle>
              <DialogDescription class="sr-only">{{ t('切换后台页面', 'Navigate the admin dashboard') }}</DialogDescription>
              <Button class="drawer-close" variant="ghost" size="icon" :aria-label="t('关闭主导航', 'Close main navigation')" @click="drawerOpen = false"><X :size="21" /></Button>
              <AppSidebar @navigate="drawerOpen = false" />
            </DialogContent>
          </Dialog>
          <Button
            v-if="showDesktopSidebar && appearancePreferences.sidebarCollapseButton"
            variant="ghost" size="icon" class="sidebar-toggle header-icon"
            :aria-label="sidebarToggleLabel" :title="sidebarToggleLabel"
            @click="selectSidebarTab"
          >
            <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" aria-hidden="true" />
          </Button>
          <RouterLink class="mobile-brand" :class="{ 'header-brand': sidebarAcrossHeader || !showDesktopSidebar }" to="/" :aria-label="t(`${appName} 首页`, `${appName} home`)">
            <img :src="brandLogo" width="29" height="29" alt="" /><span>Shadcn Admin</span>
          </RouterLink>
          <AppBreadcrumb :page-label="pageLabel" />
        </div>
        <div v-if="headerShown" class="header-actions">
          <div class="toolbar-widget-strip">
            <template v-for="widget in headerWidgets" :key="widget.id">
              <DropdownMenuRoot v-if="widget.id === 'language'">
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon" class="header-icon" :aria-label="widgetLabels.language" :title="widgetLabels.language">
                    <Languages aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuContent class="menu-content" align="end" :side-offset="12" :collision-padding="12">
                    <DropdownMenuLabel class="menu-label">{{ t('语言', 'Language') }}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup :model-value="locale" @update:model-value="setLocale">
                      <DropdownMenuRadioItem v-for="option in languageOptions" :key="option.value" :value="option.value" class="menu-item language-option">
                        <span :lang="option.value">{{ option.label }}</span>
                        <Check v-if="locale === option.value" :size="16" aria-hidden="true" />
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenuPortal>
              </DropdownMenuRoot>
              <button v-else-if="widget.id === 'search'" type="button" class="global-search-trigger" :aria-label="widgetLabels.search" aria-haspopup="dialog" :aria-expanded="searchOpen" @click="activateWidget('search')">
                <Search :size="17" aria-hidden="true" />
                <span>{{ t('搜索页面、订单、客户...', 'Search pages, orders, customers…') }}</span>
                <kbd v-if="appearancePreferences.shortcuts && appearancePreferences.shortcutSearch" aria-hidden="true"><Command v-if="usesCommandKey" :size="12" /><span v-else>Ctrl</span> K</kbd>
              </button>
              <Button
                v-else variant="ghost" size="icon" class="header-icon"
                :id="widget.id === 'preferences' ? preferencesTriggerId : undefined"
                :class="{ 'appearance-trigger': widget.id === 'preferences', 'desktop-tool': widget.id === 'theme' || widget.id === 'fullscreen' }"
                :aria-label="widgetLabels[widget.id]" :title="widget.id === 'timezone' ? timezoneLabel(appearancePreferences.timezone) : widgetLabels[widget.id]"
                :aria-haspopup="['preferences', 'notifications', 'timezone', 'lock', 'logout'].includes(widget.id) ? 'dialog' : undefined"
                :aria-expanded="widget.id === 'preferences' ? appearanceOpen : widget.id === 'notifications' ? notificationOpen : widget.id === 'timezone' ? timezoneOpen : undefined"
                @click="activateWidget(widget.id)"
              >
                <component :is="widgetIcons[widget.id]" aria-hidden="true" />
                <span v-if="widget.id === 'notifications' && unread" class="notification-dot" />
              </Button>
            </template>
          </div>
          <span class="sr-only" role="status">{{ fullscreenFailed ? t('当前浏览器无法切换全屏', 'Fullscreen is unavailable in this browser') : '' }}</span>
          <span class="header-divider" aria-hidden="true" />
          <DropdownMenuRoot>
            <DropdownMenuTrigger :id="profileTriggerId" class="profile-trigger toolbar-profile" :aria-label="t('管理员菜单', 'Admin menu')">
              <span class="profile-avatar" aria-hidden="true">{{ t('林', 'L') }}</span>
              <span class="profile-name"><strong>{{ profileName }}</strong><small>{{ t('管理员', 'Administrator') }}</small></span>
              <ChevronDown class="profile-chevron" :size="15" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent class="menu-content profile-menu" align="end" :side-offset="12" :collision-padding="12" @close-auto-focus="(helpOpen || searchOpen || notificationOpen || timezoneOpen || appearanceOpen) && $event.preventDefault()">
                <DropdownMenuLabel class="menu-label">{{ profileName }} · {{ t('管理员', 'Administrator') }}</DropdownMenuLabel>
                <DropdownMenuSeparator class="menu-divider" />
                <template v-for="widget in profileWidgets" :key="widget.id">
                  <DropdownMenuSub v-if="widget.id === 'language'">
                    <DropdownMenuSubTrigger class="menu-item">
                      <Languages :size="16" aria-hidden="true" /> {{ widgetLabels.language }} <ChevronRight class="ml-auto" :size="15" aria-hidden="true" />
                    </DropdownMenuSubTrigger>
                    <DropdownMenuPortal>
                      <DropdownMenuSubContent class="menu-content" :side-offset="6" :collision-padding="12">
                        <DropdownMenuRadioGroup :model-value="locale" @update:model-value="setLocale">
                          <DropdownMenuRadioItem v-for="option in languageOptions" :key="option.value" :value="option.value" class="menu-item language-option">
                            <span :lang="option.value">{{ option.label }}</span>
                            <Check v-if="locale === option.value" :size="16" aria-hidden="true" />
                          </DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                      </DropdownMenuSubContent>
                    </DropdownMenuPortal>
                  </DropdownMenuSub>
                  <DropdownMenuItem v-else class="menu-item" @select="activateWidget(widget.id, true)">
                    <component :is="widgetIcons[widget.id]" :size="16" aria-hidden="true" /> {{ widgetLabels[widget.id] }}
                  </DropdownMenuItem>
                </template>
                <DropdownMenuSeparator v-if="profileWidgets.length" class="menu-divider" />
                <DropdownMenuItem as-child class="menu-item"><RouterLink to="/settings"><Settings2 :size="16" /> {{ t('系统设置', 'Settings') }}</RouterLink></DropdownMenuItem>
                <DropdownMenuItem class="menu-item" @select="helpOpen = true"><CircleHelp :size="16" /> {{ t('使用帮助', 'Help') }}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenuRoot>
        </div>
      </header>
      <AppTopNavigation v-if="hasHorizontalNav" :split="split" :selected-key="rootKey" @select-branch="selectRoot" />
      <WorkspaceTabs v-show="appearancePreferences.showTabs" :maximized="maximized" @refresh="refreshPage" @maximize="maximized = !maximized" />
      </div>
      <main id="main-content" ref="mainContent" class="page-content" tabindex="-1" :aria-busy="routePending">
        <div v-if="watermark" class="workspace-watermark" aria-hidden="true" :style="{ backgroundImage: watermark }" />
        <div class="route-page"><RouterView :key="pageVersion" /></div>
        <Button v-if="showRecoveryButton" :id="preferencesTriggerId" class="preferences-recovery" variant="outline" @click="activateWidget('preferences')">
          <SlidersHorizontal aria-hidden="true" />{{ widgetLabels.preferences }}
        </Button>
      </main>
      <WorkspaceFooter />
    </div>
  </div>
  <template v-if="sessionMode === 'active'">
    <button v-if="menuInDrawer && !headerShown && !maximized" ref="navLauncher" type="button" class="navigation-launcher"
      :aria-label="t('打开主导航', 'Open main navigation')" @click="drawerOpen = true"><Menu :size="21" /></button>
    <Button v-if="showFloatingPreferences" :id="preferencesTriggerId" class="floating-preferences" size="icon" :aria-label="widgetLabels.preferences" :title="widgetLabels.preferences" aria-haspopup="dialog" @click="activateWidget('preferences')">
      <SlidersHorizontal aria-hidden="true" />
    </Button>
    <div v-if="routePending && appearancePreferences.routeProgress" class="route-progress" aria-hidden="true" />
    <div v-if="routePending && appearancePreferences.routeLoading" class="route-loading" role="status">
      <LoaderCircle :size="29" aria-hidden="true" /><span class="sr-only">{{ t('正在加载页面', 'Loading page') }}</span>
    </div>
    <aside v-if="updateAvailable" class="release-banner" :aria-label="t('版本更新', 'Version update')">
      <p role="status">{{ t('发现新版本，可刷新页面更新。', 'A new version is available. Reload to update.') }}</p>
      <div class="release-banner-actions">
        <Button variant="ghost" size="sm" @click="dismissUpdate">{{ t('稍后', 'Later') }}</Button>
        <Button size="sm" @click="reloadRelease">{{ t('立即刷新', 'Reload now') }}</Button>
      </div>
    </aside>
    <AppearanceDrawer v-model:open="appearanceOpen" :trigger-id="preferencesPosition === 'profile' && !showFloatingPreferences ? profileTriggerId : preferencesTriggerId" @clear-cache="clearWorkspaceCache" />
    <Dialog v-model:open="searchOpen">
      <DialogContent class="search-dialog" @open-auto-focus.prevent="searchInput?.focus()" @close-auto-focus="restoreToolbarFocus">
        <DialogTitle class="sr-only">{{ t('全局搜索', 'Global search') }}</DialogTitle>
        <DialogDescription class="sr-only">{{ t('查找管理页面或在业务模块内搜索记录', 'Find pages or search for business records') }}</DialogDescription>
        <form class="search-form" role="search" @submit.prevent="submitSearch">
          <Search :size="20" aria-hidden="true" />
          <input ref="searchInput" v-model="searchText" type="search" :aria-label="t('搜索内容', 'Search query')" :placeholder="t('输入页面名称、订单号或客户名', 'Enter a page name, order ID, or customer name')" autocomplete="off" />
        </form>
        <div class="search-results">
          <section v-if="matchingPages.length" :aria-label="t('页面', 'Pages')">
            <h2>{{ searchText.trim() ? t('匹配页面', 'Matching pages') : t('常用页面', 'Common pages') }}</h2>
            <button v-for="item in matchingPages" :key="item.key" type="button" class="search-result" @click="openPage(item.path)">
              <component :is="item.icon" :size="17" aria-hidden="true" /> {{ t(item.label, item.labelEn) }}
            </button>
          </section>
          <section v-if="searchText.trim()" :aria-label="t('业务记录', 'Business records')">
            <h2>{{ t('搜索业务记录', 'Search business records') }}</h2>
            <button v-for="item in recordSections" :key="item.key" type="button" class="search-result" @click="searchIn(item.path)">
              <component :is="item.icon" :size="17" aria-hidden="true" /> {{ t(`在${item.label}中搜索`, `Search ${item.labelEn.toLowerCase()}`) }}
            </button>
          </section>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog v-model:open="notificationOpen">
      <DialogContent @close-auto-focus="restoreToolbarFocus">
        <DialogTitle class="dialog-title">{{ t('消息通知', 'Notifications') }}</DialogTitle>
        <DialogDescription class="sr-only">{{ t('查看订单和库存提醒', 'Review order and inventory alerts') }}</DialogDescription>
        <div class="notice-list">
          <RouterLink v-for="notice in visibleNotices" :key="notice.id" :to="notice.path" class="menu-item notice-item" @click="markRead([notice.id]); notificationOpen = false">
            <span class="notice-icon"><component :is="notice.icon" :size="17" aria-hidden="true" /></span>
            <span class="notice-copy">
              <strong>{{ notice.title }}<i v-if="!readNotices.includes(notice.id)" /></strong>
              <span>{{ notice.description }}</span><small>{{ notice.time }}</small>
            </span>
          </RouterLink>
          <p v-if="!visibleNotices.length" class="notice-empty">{{ t('暂无消息通知', 'No notifications') }}</p>
        </div>
        <div v-if="visibleNotices.length" class="help-actions">
          <Button variant="outline" size="sm" :disabled="!unread" @click="markRead(visibleNotices.map(notice => notice.id))"><Check :size="16" aria-hidden="true" />{{ t('全部标为已读', 'Mark all as read') }}</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog v-model:open="timezoneOpen">
      <DialogContent @close-auto-focus="restoreToolbarFocus">
        <DialogTitle class="dialog-title">{{ widgetLabels.timezone }}</DialogTitle>
        <DialogDescription class="dialog-description">{{ timezoneTime }}</DialogDescription>
        <label class="timezone-field">
          {{ t('当前时区', 'Current time zone') }}
          <select :value="appearancePreferences.timezone" @change="setAppearancePreferences({ timezone: ($event.target as HTMLSelectElement).value })">
            <option v-for="zone in timezoneOptions" :key="zone" :value="zone">{{ timezoneLabel(zone) }}</option>
          </select>
        </label>
      </DialogContent>
    </Dialog>
    <Dialog v-model:open="helpOpen">
      <DialogContent @close-auto-focus="restoreProfileFocus">
        <DialogTitle class="dialog-title">{{ t('使用帮助', 'Help') }}</DialogTitle>
        <DialogDescription class="dialog-description">{{ t('使用导航切换业务模块，启用搜索快捷键后可按 Ctrl + K（Mac 为 ⌘ + K）查找页面和业务记录。', 'Use the navigation to switch modules. With the search shortcut enabled, press Ctrl + K (⌘ + K on Mac) to find pages and records.') }}</DialogDescription>
        <p class="help-copy">{{ t('订单、商品和客户均为演示数据。管理页面中的修改保存在当前浏览器。', 'Orders, products, and customers are demo data. Changes are stored in this browser.') }}</p>
        <div class="help-actions"><Button @click="helpOpen = false">{{ t('知道了', 'Got it') }}</Button></div>
      </DialogContent>
    </Dialog>
  </template>
  <WorkspaceSession ref="session" v-model="sessionMode" />
</template>

<style scoped>
.language-option { justify-content: space-between; }
.language-option[data-state="checked"] > svg { color: var(--primary); }
.notice-list { display: grid; gap: 4px; margin-top: 12px; }
.notice-list > .notice-item:hover { background: var(--accent); }
.timezone-field { display: grid; gap: 7px; margin-top: 14px; font-size: .875rem; font-weight: 620; }
.timezone-field select { width: 100%; min-height: 42px; padding: 5px 8px; border: 1px solid var(--input); border-radius: var(--radius); background: var(--card); }
.header-actions { flex: 0 1 auto; min-width: 0; }
.breadcrumbs > :is(a, span) { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.breadcrumbs > .breadcrumb-ancestor { color: inherit; font-weight: inherit; }
.breadcrumbs > svg { flex: none; }

@media (min-width: 768px) {
  .header-left { flex: 1; }
  .header-left > :not(.breadcrumbs) { flex: none; }
  .breadcrumbs { container-type: inline-size; flex: 1; }
}

@container (width < 21rem) {
  .breadcrumbs > :is(.breadcrumb-ancestor, .breadcrumb-ancestor + svg) { display: none; }
}

@container (width < 9.5rem) {
  .breadcrumbs > :is(a, a + svg) { display: none; }
}

@media (max-width: 767px) {
  .header-left { flex: 1; }
  .header-left > .mobile-menu { flex: none; }
  .mobile-brand { min-width: 0; }
  .mobile-brand > span { overflow: hidden; text-overflow: ellipsis; }
}

@media (max-width: 380px) {
  .mobile-brand > span { display: none; }
}

@media (max-width: 355px) {
  .header-left { gap: 3px; }
  .app-header {
    column-gap: 3px;
    padding-inline: max(8px, env(safe-area-inset-left)) max(5px, env(safe-area-inset-right));
  }
  .header-actions { gap: 1px; }
  .mobile-brand img { max-width: 100%; height: auto; }
}
</style>
