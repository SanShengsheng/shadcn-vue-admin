import { reactive, readonly } from 'vue'

export const accentOptions = [
  { value: 'default', color: '#6155ee' }, { value: 'violet', color: '#7c3aed' },
  { value: 'pink', color: '#db2777' }, { value: 'rose', color: '#e11d48' },
  { value: 'skyBlue', color: '#0284c7' }, { value: 'deepBlue', color: '#2563eb' },
  { value: 'green', color: '#16a34a' }, { value: 'deepGreen', color: '#047857' },
  { value: 'orange', color: '#ea580c' }, { value: 'yellow', color: '#a16207' },
  { value: 'zinc', color: '#52525b' }, { value: 'neutral', color: '#525252' },
  { value: 'slate', color: '#475569' }, { value: 'gray', color: '#4b5563' },
  { value: 'custom', color: '#6155ee' }, { value: 'blue', color: '#007aff' }, { value: 'teal', color: '#30b0c7' },
] as const

export const widgetIds = ['search', 'preferences', 'theme', 'language', 'timezone', 'fullscreen', 'refresh', 'notifications', 'lock', 'logout'] as const
export type WidgetId = (typeof widgetIds)[number]
export type WidgetPosition = 'header' | 'profile' | 'hidden' | 'auto' | 'floating'
export interface WidgetPreference { id: WidgetId; position: WidgetPosition }

export const timezoneOptions = [...new Set([
  'Asia/Shanghai', 'Asia/Tokyo', 'UTC',
  ...(Intl.supportedValuesOf?.('timeZone') ?? []),
])]

export interface AppearancePreferences {
  theme: 'light' | 'dark' | 'system'
  accent: (typeof accentOptions)[number]['value']
  customAccent: string
  semiDarkSidebar: boolean
  semiDarkSubSidebar: boolean
  semiDarkHeader: boolean
  colorWeak: boolean
  grayscale: boolean
  radius: number
  fontSize: number
  layout: 'sidebar' | 'top' | 'two-column' | 'header-sidebar' | 'mixed-sidebar' | 'mixed-two-column' | 'content-only'
  contentWidth: 'fluid' | 'contained'
  contentMaxWidth: number
  sidebarVisible: boolean
  sidebarDraggable: boolean
  sidebarCollapsed: boolean
  sidebarHover: boolean
  sidebarCollapsedLabels: boolean
  sidebarAutoActivate: boolean
  sidebarCollapseButton: boolean
  sidebarPinButton: boolean
  sidebarPinned: boolean
  sidebarWidth: number
  headerVisible: boolean
  headerMode: 'static' | 'fixed' | 'auto' | 'auto-scroll'
  headerMenuAlign: 'start' | 'center' | 'end'
  navStyle: 'rounded' | 'plain'
  navSplit: boolean
  navAccordion: boolean
  showBreadcrumb: boolean
  breadcrumbHideSingle: boolean
  breadcrumbIcons: boolean
  breadcrumbHome: boolean
  breadcrumbBackground: boolean
  showTabs: boolean
  tabsPersist: boolean
  tabsMru: boolean
  tabsMaxCount: number
  tabsDraggable: boolean
  tabsWheel: boolean
  tabsMiddleClick: boolean
  tabsIcons: boolean
  tabsMore: boolean
  tabsMaximize: boolean
  tabsStyle: 'chrome' | 'card' | 'plain' | 'brisk'
  widgets: WidgetPreference[]
  footerVisible: boolean
  footerFixed: boolean
  copyrightVisible: boolean
  copyrightCompany: string
  copyrightUrl: string
  copyrightYear: string
  copyrightIcp: string
  copyrightIcpUrl: string
  timezone: string
  dynamicTitle: boolean
  watermark: boolean
  watermarkText: string
  checkUpdates: boolean
  showCopyPreferences: boolean
  pinPreferenceTabs: boolean
  motion: boolean
  routeProgress: boolean
  routeLoading: boolean
  transition: 'fade' | 'fade-slide' | 'fade-up' | 'fade-down'
  shortcuts: boolean
  shortcutSearch: boolean
  shortcutLogout: boolean
  shortcutLock: boolean
  shortcutEscape: boolean
}

const storageKey = 'northstar.appearance'
const defaults: AppearancePreferences = {
  theme: 'light', accent: 'default', customAccent: '#6155ee',
  semiDarkSidebar: true, semiDarkSubSidebar: false, semiDarkHeader: false,
  colorWeak: false, grayscale: false, radius: 0.75, fontSize: 16,
  layout: 'sidebar', contentWidth: 'fluid', contentMaxWidth: 1200,
  sidebarVisible: true, sidebarDraggable: true, sidebarCollapsed: false,
  sidebarHover: true, sidebarCollapsedLabels: true, sidebarAutoActivate: true,
  sidebarCollapseButton: true, sidebarPinButton: true, sidebarPinned: true, sidebarWidth: 244,
  headerVisible: true, headerMode: 'fixed', headerMenuAlign: 'start', navStyle: 'rounded',
  navSplit: true, navAccordion: false, showBreadcrumb: true,
  breadcrumbHideSingle: false, breadcrumbIcons: false, breadcrumbHome: true, breadcrumbBackground: false,
  showTabs: true, tabsPersist: true, tabsMru: false, tabsMaxCount: 0, tabsDraggable: true,
  tabsWheel: true, tabsMiddleClick: true, tabsIcons: true, tabsMore: true, tabsMaximize: true, tabsStyle: 'card',
  widgets: [
    { id: 'search', position: 'header' }, { id: 'timezone', position: 'profile' },
    { id: 'fullscreen', position: 'header' }, { id: 'theme', position: 'header' }, { id: 'language', position: 'header' },
    { id: 'preferences', position: 'auto' }, { id: 'notifications', position: 'header' },
    { id: 'refresh', position: 'profile' }, { id: 'lock', position: 'profile' }, { id: 'logout', position: 'profile' },
  ],
  footerVisible: false, footerFixed: false, copyrightVisible: true,
  copyrightCompany: '', copyrightUrl: '', copyrightYear: String(new Date().getFullYear()), copyrightIcp: '', copyrightIcpUrl: '',
  timezone: 'Asia/Shanghai', dynamicTitle: true, watermark: false, watermarkText: '',
  checkUpdates: true, showCopyPreferences: true, pinPreferenceTabs: true, motion: true, routeProgress: true, routeLoading: false, transition: 'fade-slide',
  shortcuts: true, shortcutSearch: true, shortcutLogout: true, shortcutLock: true, shortcutEscape: true,
}

function oneOf<T extends string>(value: unknown, choices: readonly T[], fallback: T): T {
  return choices.find(choice => choice === value) ?? fallback
}

function bounded(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}

function normalizeWidgets(value: unknown): WidgetPreference[] {
  const widgets: WidgetPreference[] = []
  const seen = new Set<WidgetId>()
  for (const item of Array.isArray(value) ? value : []) {
    const fallback = defaults.widgets.find(widget => widget.id === item?.id)
    if (!fallback || seen.has(fallback.id)) continue
    const positions: WidgetPosition[] = ['header', 'profile', 'hidden']
    if (fallback.id === 'preferences') positions.push('auto', 'floating')
    widgets.push({ id: fallback.id, position: oneOf(item.position, positions, fallback.position) })
    seen.add(fallback.id)
  }
  return [...widgets, ...defaults.widgets.filter(widget => !seen.has(widget.id)).map(widget => ({ ...widget }))]
}

function normalizeAppearance(value: unknown): AppearancePreferences {
  const stored = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const result = { ...defaults }
  for (const key of Object.keys(defaults) as (keyof AppearancePreferences)[]) {
    const next = stored[key]
    if (typeof defaults[key] === 'boolean' && typeof next === 'boolean') Object.assign(result, { [key]: next })
  }
  const layouts = ['sidebar', 'top', 'two-column', 'header-sidebar', 'mixed-sidebar', 'mixed-two-column', 'content-only'] as const
  const readText = (key: keyof AppearancePreferences) => typeof stored[key] === 'string' ? stored[key].slice(0, 500) : String(defaults[key])
  return {
    ...result,
    theme: oneOf(stored.theme, ['light', 'dark', 'system'], defaults.theme),
    accent: oneOf(stored.accent, accentOptions.map(option => option.value), defaults.accent),
    customAccent: /^#[\da-f]{6}$/i.test(readText('customAccent')) ? readText('customAccent') : defaults.customAccent,
    layout: oneOf(stored.layout, layouts, defaults.layout),
    sidebarCollapsed: stored.layout === 'compact' ? true : result.sidebarCollapsed,
    sidebarWidth: Math.round(bounded(stored.sidebarWidth, 160, 320, defaults.sidebarWidth)),
    contentWidth: oneOf(stored.contentWidth, ['fluid', 'contained'], defaults.contentWidth),
    contentMaxWidth: Math.round(bounded(stored.contentMaxWidth, 600, 2400, defaults.contentMaxWidth)),
    headerMode: oneOf(stored.headerMode, ['static', 'fixed', 'auto', 'auto-scroll'], defaults.headerMode),
    headerMenuAlign: oneOf(stored.headerMenuAlign, ['start', 'center', 'end'], defaults.headerMenuAlign),
    navStyle: oneOf(stored.navStyle, ['rounded', 'plain'], defaults.navStyle),
    radius: bounded(stored.radius, 0, 1, defaults.radius),
    fontSize: Math.round(bounded(stored.fontSize, 15, 22, defaults.fontSize)),
    tabsMaxCount: Math.round(bounded(stored.tabsMaxCount, 0, 100, defaults.tabsMaxCount)),
    tabsStyle: oneOf(stored.tabsStyle, ['chrome', 'card', 'plain', 'brisk'], defaults.tabsStyle),
    widgets: normalizeWidgets(stored.widgets),
    copyrightCompany: readText('copyrightCompany'), copyrightUrl: readText('copyrightUrl'),
    copyrightYear: readText('copyrightYear'), copyrightIcp: readText('copyrightIcp'), copyrightIcpUrl: readText('copyrightIcpUrl'),
    timezone: oneOf(stored.timezone, timezoneOptions, defaults.timezone),
    watermarkText: readText('watermarkText'),
    transition: oneOf(stored.transition, ['fade', 'fade-slide', 'fade-up', 'fade-down'], defaults.transition),
  }
}

function loadAppearance(): AppearancePreferences {
  try {
    return normalizeAppearance(JSON.parse(localStorage.getItem(storageKey) ?? 'null'))
  } catch {
    return normalizeAppearance(null)
  }
}

const preferences = reactive(loadAppearance())
export const appearancePreferences = readonly(preferences)

export function setAppearancePreferences(patch: Partial<AppearancePreferences>) {
  Object.assign(preferences, normalizeAppearance({ ...preferences, ...patch }))
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences))
    return true
  } catch {
    return false
  }
}

export function resetAppearancePreferences() {
  return setAppearancePreferences(defaults)
}

export function getAppearanceOverrides() {
  return Object.fromEntries(Object.entries(preferences).filter(([key, value]) => key === 'widgets'
    ? JSON.stringify(value) !== JSON.stringify(defaults.widgets)
    : value !== defaults[key as keyof AppearancePreferences]))
}
