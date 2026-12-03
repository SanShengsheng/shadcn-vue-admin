import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { appearancePreferences as preferences, setAppearancePreferences } from '@/data/appearance'
import { getMenuTrail, menuGroups, type MenuBranch, type MenuNode } from '@/data/navigation'

const roots = menuGroups.flatMap(group => group.nodes)
const compactWidth = 84
const minSidebarWidth = 160
const maxSidebarWidth = 320

function firstPage(node: MenuNode): string | undefined {
  return 'children' in node ? node.children.map(firstPage).find(Boolean) : node.path
}

function sectionGroups(node: MenuNode | undefined) {
  return node && 'children' in node ? [{ ...node, nodes: node.children }] : []
}

export function useNavigationLayout() {
  const route = useRoute()
  const router = useRouter()
  const narrowScreen = window.matchMedia('(min-width: 768px) and (max-width: 1099px)')
  const narrow = ref(narrowScreen.matches)
  const desktopScreen = window.matchMedia('(min-width: 768px)')
  const desktop = ref(desktopScreen.matches)
  const hover = ref(false)
  const collapsedOverride = ref<boolean | null>(null)
  const rootKey = ref('overview')
  const railKey = ref('')
  const hoverRailKey = ref('')
  const lastPaths = new Map<string, string>()
  const dragWidth = ref<number>()
  const scrolledHeader = ref(false)
  const chrome = ref<HTMLElement>()
  const chromeHeight = ref(0)

  const headerShown = computed(() => preferences.headerVisible && preferences.layout !== 'content-only')
  const hasHorizontalNav = computed(() => ['top', 'mixed-sidebar', 'mixed-two-column'].includes(preferences.layout))
  const columnMode = computed(() => preferences.layout === 'two-column' || preferences.layout === 'mixed-two-column')
  const split = computed(() => preferences.sidebarVisible && (preferences.layout === 'mixed-two-column'
    || (preferences.layout === 'mixed-sidebar' && preferences.navSplit)))
  const selectedRoot = computed(() => roots.find(node => node.key === rootKey.value))
  const sidebarGroups = computed(() => split.value ? sectionGroups(selectedRoot.value) : menuGroups)
  const railNodes = computed(() => sidebarGroups.value.flatMap(group => group.nodes))
  const selectedRail = computed(() => railNodes.value.find(node => node.key === (hoverRailKey.value || railKey.value)))
  const secondaryGroups = computed(() => sectionGroups(selectedRail.value))
  const showDesktopSidebar = computed(() => preferences.sidebarVisible && preferences.layout !== 'top'
    && preferences.layout !== 'content-only' && sidebarGroups.value.length > 0)
  const collapsed = computed(() => collapsedOverride.value ?? (preferences.sidebarCollapsed || narrow.value))
  const temporarilyExpanded = computed(() => collapsed.value && hover.value && preferences.sidebarHover)
  const compact = computed(() => collapsed.value && !temporarilyExpanded.value)
  const showSecondary = computed(() => columnMode.value && secondaryGroups.value.length > 0 && !compact.value)
  const sidebarAcrossHeader = computed(() => headerShown.value
    && ['header-sidebar', 'mixed-sidebar', 'mixed-two-column'].includes(preferences.layout))
  const menuInDrawer = computed(() => preferences.layout !== 'content-only'
    && (!desktop.value || (!showDesktopSidebar.value && !hasHorizontalNav.value)))
  const canResizeSidebar = computed(() => showDesktopSidebar.value && preferences.sidebarDraggable && !compact.value
    && (!columnMode.value || showSecondary.value))
  const shellStyle = computed(() => {
    const width = dragWidth.value ?? preferences.sidebarWidth
    const extra = secondaryGroups.value.length > 0 ? width : 0
    const expanded = columnMode.value ? compactWidth + extra : width
    const restWidth = showDesktopSidebar.value ? (collapsed.value ? compactWidth : expanded) : 0
    return {
      '--sidebar-width': `${restWidth}px`,
      '--sidebar-visual-width': `${showDesktopSidebar.value && temporarilyExpanded.value ? expanded : restWidth}px`,
      '--sidebar-rail-width': `${compactWidth}px`,
      '--sidebar-header-offset': `${sidebarAcrossHeader.value && !scrolledHeader.value ? chromeHeight.value : 0}px`,
      '--sidebar-static-offset': `${sidebarAcrossHeader.value ? chromeHeight.value : 0}px`,
      '--chrome-height': `${chromeHeight.value}px`,
      '--fixed-content-width': `${preferences.contentMaxWidth}px`,
    }
  })

  watch(() => route.matched[route.matched.length - 1]?.path ?? route.path, path => {
    const trail = getMenuTrail(path)
    const [root, child] = trail
    if (root) rootKey.value = root.key
    railKey.value = (preferences.layout === 'mixed-two-column' ? child : root)?.key ?? ''
    for (const node of trail) lastPaths.set(node.key, path)
    hoverRailKey.value = ''
  }, { immediate: true })

  watch(() => preferences.layout, () => {
    const [root, child] = getMenuTrail(route.matched[route.matched.length - 1]?.path ?? route.path)
    if (root) rootKey.value = root.key
    railKey.value = (preferences.layout === 'mixed-two-column' ? child : root)?.key ?? ''
    collapsedOverride.value = null
    hover.value = false
    hoverRailKey.value = ''
  })

  watch(() => preferences.sidebarCollapsed, () => {
    collapsedOverride.value = null
  }, { flush: 'sync' })

  function activate(node: MenuBranch) {
    if (!preferences.sidebarAutoActivate) return
    const target = lastPaths.get(node.key) ?? firstPage(node)
    if (target) void router.push(target)
  }

  function selectRoot(node: MenuBranch) {
    rootKey.value = node.key
    const lastPath = lastPaths.get(node.key)
    const previous = lastPath && getMenuTrail(lastPath)[1]
    railKey.value = previous && 'children' in previous ? previous.key : ''
    if (!railKey.value) railKey.value = node.children.find(child => 'children' in child)?.key ?? ''
    activate(node)
  }

  function selectRail(node: MenuBranch) {
    railKey.value = node.key
    hoverRailKey.value = ''
    if (collapsed.value) collapsedOverride.value = false
    activate(node)
  }

  function previewRail(node: MenuNode) {
    if (preferences.sidebarHover && (collapsed.value || !preferences.sidebarPinned)) hoverRailKey.value = node.key
  }

  function selectSidebarTab() {
    if (collapsed.value) {
      if (preferences.sidebarCollapsed) setAppearancePreferences({ sidebarCollapsed: false })
      collapsedOverride.value = false
    } else {
      setAppearancePreferences({ sidebarCollapsed: true, sidebarPinned: false })
      collapsedOverride.value = true
    }
  }

  function pinSidebar() {
    if (preferences.sidebarPinned && !collapsed.value) {
      setAppearancePreferences({ sidebarPinned: false })
      return
    }
    if (hoverRailKey.value) railKey.value = hoverRailKey.value
    setAppearancePreferences({ sidebarPinned: true, sidebarCollapsed: false })
    collapsedOverride.value = false
  }

  function stopSidebarPreview() {
    hover.value = false
    hoverRailKey.value = ''
  }

  function setDragWidth(width: number) {
    dragWidth.value = Math.max(minSidebarWidth, Math.min(maxSidebarWidth, Math.round(width)))
  }

  let dragStart: { pointer: number; width: number } | undefined
  function startSidebarDrag(event: PointerEvent) {
    if (event.button !== 0 || !(event.currentTarget instanceof Element)) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart = { pointer: event.clientX, width: preferences.sidebarWidth }
  }

  function dragSidebar(event: PointerEvent) {
    if (dragStart) setDragWidth(dragStart.width + event.clientX - dragStart.pointer)
  }

  function finishSidebarDrag(commit: boolean) {
    if (commit && dragWidth.value !== undefined) setAppearancePreferences({ sidebarWidth: dragWidth.value })
    dragStart = undefined
    dragWidth.value = undefined
  }

  function resizeSidebarWithKey(event: KeyboardEvent) {
    const step = event.key === 'ArrowLeft' ? -10 : event.key === 'ArrowRight' ? 10 : 0
    if (!step) return
    event.preventDefault()
    setDragWidth(preferences.sidebarWidth + step)
    finishSidebarDrag(true)
  }

  let lastScroll = window.scrollY
  function updateHeaderScroll() {
    const y = window.scrollY
    if (y <= chromeHeight.value) scrolledHeader.value = false
    else if (preferences.headerMode === 'auto-scroll' && y !== lastScroll) scrolledHeader.value = y > lastScroll
    else if (preferences.headerMode === 'auto') scrolledHeader.value = !chrome.value?.matches(':hover, :focus-within')
    lastScroll = y
  }

  function updateHeaderPointer(event: PointerEvent) {
    if (preferences.headerMode !== 'auto' || window.scrollY <= chromeHeight.value) return
    scrolledHeader.value = event.clientY > (scrolledHeader.value ? 8 : chromeHeight.value)
  }

  function syncViewport() {
    narrow.value = narrowScreen.matches
    desktop.value = desktopScreen.matches
    collapsedOverride.value = null
    stopSidebarPreview()
  }

  let observer: ResizeObserver | undefined
  onMounted(() => {
    window.addEventListener('scroll', updateHeaderScroll, { passive: true })
    window.addEventListener('pointermove', updateHeaderPointer, { passive: true })
    narrowScreen.addEventListener('change', syncViewport)
    desktopScreen.addEventListener('change', syncViewport)
    observer = new ResizeObserver(() => { chromeHeight.value = chrome.value?.offsetHeight ?? 0 })
    if (chrome.value) observer.observe(chrome.value)
  })
  onUnmounted(() => {
    window.removeEventListener('scroll', updateHeaderScroll)
    window.removeEventListener('pointermove', updateHeaderPointer)
    narrowScreen.removeEventListener('change', syncViewport)
    desktopScreen.removeEventListener('change', syncViewport)
    observer?.disconnect()
  })

  watch(() => preferences.headerMode, () => { scrolledHeader.value = false })

  return {
    collapsed, compact, hover, headerShown, hasHorizontalNav, columnMode, split, rootKey, sidebarGroups,
    secondaryGroups, selectedRail, showDesktopSidebar, showSecondary, sidebarAcrossHeader, menuInDrawer,
    canResizeSidebar, shellStyle, selectRoot, selectRail, previewRail, selectSidebarTab, pinSidebar,
    stopSidebarPreview, dragWidth, startSidebarDrag, dragSidebar, finishSidebarDrag, resizeSidebarWithKey,
    scrolledHeader, chrome,
  }
}
