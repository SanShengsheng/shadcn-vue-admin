import { accentOptions, appearancePreferences, timezoneOptions, type AppearancePreferences } from '@/data/appearance'

export type Copy = readonly [zh: string, en: string]
export type FieldValue = boolean | number | string
type FieldKey = { [K in keyof AppearancePreferences]: AppearancePreferences[K] extends FieldValue ? K : never }[keyof AppearancePreferences]

interface Choice {
  value: string | number
  label: Copy
  color?: string
}

export interface Field {
  key: FieldKey
  type: 'switch' | 'select' | 'text' | 'number' | 'color' | 'cards' | 'swatches'
  label: Copy
  hint?: Copy
  choices?: () => readonly Choice[]
  min?: number
  max?: number
  step?: number
  maxLength?: number
  layoutPreview?: boolean
  when?: () => boolean
  disabled?: () => boolean
}

interface Group {
  key: string
  title: Copy
  fields?: Field[]
}

const accentLabels: Record<AppearancePreferences['accent'], Copy> = {
  default: ['默认', 'Default'], violet: ['紫罗兰', 'Violet'], pink: ['粉色', 'Pink'], rose: ['玫瑰', 'Rose'],
  skyBlue: ['天蓝', 'Sky blue'], deepBlue: ['深蓝', 'Deep blue'], green: ['绿色', 'Green'], deepGreen: ['深绿', 'Deep green'],
  orange: ['橙色', 'Orange'], yellow: ['黄色', 'Yellow'], zinc: ['锌灰', 'Zinc'], neutral: ['中性灰', 'Neutral'],
  slate: ['石板灰', 'Slate'], gray: ['灰色', 'Gray'], custom: ['自定义', 'Custom'], blue: ['蓝色', 'Blue'], teal: ['青色', 'Teal'],
}

const toggle = (key: FieldKey, label: Copy, hint?: Copy): Field => ({ key, type: 'switch', label, hint })
const shortcut = (key: FieldKey, label: Copy, hint: Copy): Field => ({
  ...toggle(key, label, hint), disabled: () => !appearancePreferences.shortcuts,
})
const options = (...choices: readonly [string | number, string, string][]) => () =>
  choices.map(([value, zh, en]) => ({ value, label: [zh, en] as const }))

export const appearanceSections: Record<'appearance' | 'layout' | 'shortcuts' | 'general', Group[]> = {
  appearance: [
    {
      key: 'theme', title: ['主题', 'Theme'], fields: [
        { key: 'theme', type: 'cards', label: ['主题模式', 'Color mode'], choices: options(['light', '浅色', 'Light'], ['dark', '深色', 'Dark'], ['system', '跟随系统', 'System']) },
        toggle('semiDarkSidebar', ['半深色侧边栏', 'Dark sidebar in light mode']),
        toggle('semiDarkSubSidebar', ['半深色子侧边栏', 'Dark secondary sidebar in light mode']),
        toggle('semiDarkHeader', ['半深色顶栏', 'Dark header in light mode']),
      ],
    },
    {
      key: 'accent', title: ['主题色', 'Accent colors'], fields: [
        {
          key: 'accent', type: 'swatches', label: ['预设主题色', 'Color presets'],
          choices: () => accentOptions
            .filter(({ value }) => (value !== 'blue' && value !== 'teal') || value === appearancePreferences.accent)
            .map(({ value, color }) => ({ value, label: accentLabels[value], color: value === 'custom' ? appearancePreferences.customAccent : color })),
        },
        { key: 'customAccent', type: 'color', label: ['自定义主题色', 'Custom accent color'], when: () => appearancePreferences.accent === 'custom' },
      ],
    },
    {
      key: 'visual', title: ['视觉设置', 'Visual settings'], fields: [
        { key: 'radius', type: 'select', label: ['圆角', 'Corner radius'], choices: options([0, '无', 'None'], [.25, '0.25 rem', '0.25 rem'], [.5, '0.5 rem', '0.5 rem'], [.75, '0.75 rem', '0.75 rem'], [1, '1 rem', '1 rem']) },
        { key: 'fontSize', type: 'number', label: ['字体大小', 'Font size'], hint: ['单位为 px，范围 15–22。', '15–22 px.'], min: 15, max: 22, step: 1 },
        toggle('colorWeak', ['色弱模式', 'Color vision mode']),
        toggle('grayscale', ['灰色模式', 'Grayscale']),
      ],
    },
  ],
  layout: [
    {
      key: 'layout', title: ['整体布局', 'Layout'], fields: [
        {
          key: 'layout', type: 'cards', label: ['导航布局', 'Navigation layout'], layoutPreview: true,
          choices: options(
            ['sidebar', '侧边导航', 'Sidebar'], ['two-column', '双列导航', 'Two-column sidebar'], ['top', '顶部导航', 'Top navigation'],
            ['header-sidebar', '顶部通栏 + 侧边导航', 'Full-width header + sidebar'], ['mixed-sidebar', '顶部混合导航', 'Mixed navigation'],
            ['mixed-two-column', '双列混合导航', 'Mixed two-column navigation'], ['content-only', '内容全屏', 'Content only'],
          ),
        },
        { key: 'contentWidth', type: 'select', label: ['内容宽度', 'Content width'], choices: options(['fluid', '流式', 'Fluid'], ['contained', '定宽', 'Fixed width']) },
        { key: 'contentMaxWidth', type: 'number', label: ['定宽最大值', 'Maximum content width'], hint: ['单位为 px。', 'In pixels.'], min: 600, max: 2400, step: 10, when: () => appearancePreferences.contentWidth === 'contained' },
      ],
    },
    {
      key: 'sidebar', title: ['侧边栏', 'Sidebar'], fields: [
        toggle('sidebarVisible', ['显示侧边栏', 'Show sidebar']),
        toggle('sidebarDraggable', ['侧边栏可拖拽调宽', 'Resize sidebar by dragging']),
        toggle('sidebarCollapsed', ['折叠侧边栏', 'Collapse sidebar']),
        toggle('sidebarHover', ['悬停展开折叠侧边栏', 'Expand collapsed sidebar on hover']),
        toggle('sidebarCollapsedLabels', ['折叠时显示菜单名', 'Show labels when collapsed']),
        toggle('sidebarAutoActivate', ['自动激活子菜单', 'Automatically open first child']),
        toggle('sidebarCollapseButton', ['显示折叠按钮', 'Show collapse button']),
        toggle('sidebarPinButton', ['显示固定按钮', 'Show pin button']),
        toggle('sidebarPinned', ['固定侧边栏', 'Pin sidebar']),
        { key: 'sidebarWidth', type: 'number', label: ['侧边栏宽度', 'Sidebar width'], hint: ['单位为 px，范围 160–320。', '160–320 px.'], min: 160, max: 320, step: 10 },
      ],
    },
    {
      key: 'header', title: ['顶栏', 'Header'], fields: [
        toggle('headerVisible', ['显示顶栏', 'Show header']),
        { key: 'headerMode', type: 'select', label: ['顶栏模式', 'Header mode'], choices: options(['static', '静态', 'Static'], ['fixed', '固定', 'Fixed'], ['auto', '自动隐藏', 'Auto hide'], ['auto-scroll', '随滚动显隐', 'Show based on scroll']) },
        { key: 'headerMenuAlign', type: 'select', label: ['顶部菜单位置', 'Top menu alignment'], choices: options(['start', '左对齐', 'Start'], ['center', '居中', 'Center'], ['end', '右对齐', 'End']) },
      ],
    },
    {
      key: 'navigation', title: ['导航菜单', 'Navigation menu'], fields: [
        { key: 'navStyle', type: 'select', label: ['菜单风格', 'Menu style'], choices: options(['rounded', '圆润', 'Rounded'], ['plain', '朴素', 'Plain']) },
        toggle('navSplit', ['导航分割', 'Split navigation']),
        toggle('navAccordion', ['手风琴菜单', 'Accordion menus']),
      ],
    },
    {
      key: 'breadcrumb', title: ['面包屑导航', 'Breadcrumbs'], fields: [
        toggle('showBreadcrumb', ['显示面包屑', 'Show breadcrumbs']),
        toggle('breadcrumbHideSingle', ['仅有一项时隐藏', 'Hide a single breadcrumb']),
        toggle('breadcrumbIcons', ['显示面包屑图标', 'Show breadcrumb icons']),
        toggle('breadcrumbHome', ['显示首页', 'Include home']),
        toggle('breadcrumbBackground', ['显示面包屑背景', 'Show breadcrumb background']),
      ],
    },
    {
      key: 'page-tabs', title: ['标签栏', 'Page tabs'], fields: [
        toggle('showTabs', ['显示标签栏', 'Show page tabs']),
        toggle('tabsPersist', ['持久化标签页', 'Restore tabs after reload']),
        toggle('tabsMru', ['关闭时返回最近访问页', 'Return to the most recently used tab']),
        { key: 'tabsMaxCount', type: 'number', label: ['最大标签数', 'Maximum number of tabs'], hint: ['设为 0 时不限数量。', 'Use 0 for unlimited tabs.'], min: 0, max: 100, step: 1 },
        toggle('tabsDraggable', ['拖拽排序', 'Drag to reorder tabs']),
        toggle('tabsWheel', ['滚轮横向滚动', 'Scroll tabs with the mouse wheel']),
        toggle('tabsMiddleClick', ['鼠标中键关闭', 'Middle-click to close tabs']),
        toggle('tabsIcons', ['显示标签图标', 'Show tab icons']),
        toggle('tabsMore', ['显示更多操作', 'Show more tab actions']),
        toggle('tabsMaximize', ['显示最大化按钮', 'Show maximize button']),
        { key: 'tabsStyle', type: 'select', label: ['标签风格', 'Tab style'], choices: options(['chrome', 'Chrome', 'Chrome'], ['card', '卡片', 'Card'], ['plain', '朴素', 'Plain'], ['brisk', '轻快', 'Brisk']) },
      ],
    },
    { key: 'widgets', title: ['工具栏组件', 'Toolbar widgets'] },
    {
      key: 'footer', title: ['页脚', 'Footer'], fields: [
        toggle('footerVisible', ['显示页脚', 'Show footer']),
        toggle('footerFixed', ['固定页脚', 'Fix footer to the bottom']),
      ],
    },
    {
      key: 'copyright', title: ['版权信息', 'Copyright'], fields: [
        toggle('copyrightVisible', ['显示版权', 'Show copyright']),
        { key: 'copyrightCompany', type: 'text', label: ['公司名称', 'Company name'], maxLength: 100 },
        { key: 'copyrightUrl', type: 'text', label: ['公司链接', 'Company link'], maxLength: 1000 },
        { key: 'copyrightYear', type: 'text', label: ['版权年份', 'Copyright year'], maxLength: 32 },
        { key: 'copyrightIcp', type: 'text', label: ['备案号', 'ICP registration'], maxLength: 100 },
        { key: 'copyrightIcpUrl', type: 'text', label: ['备案链接', 'ICP link'], maxLength: 1000 },
      ],
    },
  ],
  shortcuts: [
    {
      key: 'global-shortcuts', title: ['全局快捷键', 'Global shortcuts'], fields: [
        toggle('shortcuts', ['启用全局快捷键', 'Enable global shortcuts']),
        shortcut('shortcutSearch', ['全局搜索', 'Global search'], ['Ctrl / ⌘ + K', 'Ctrl / ⌘ + K']),
        shortcut('shortcutLogout', ['退出工作台', 'Sign out'], ['Alt / Option + Q', 'Alt / Option + Q']),
        shortcut('shortcutLock', ['锁定屏幕', 'Lock screen'], ['Alt / Option + L', 'Alt / Option + L']),
        shortcut('shortcutEscape', ['关闭弹层', 'Close overlays'], ['Esc', 'Esc']),
      ],
    },
  ],
  general: [
    {
      key: 'general', title: ['应用', 'Application'], fields: [
        { key: 'timezone', type: 'select', label: ['时区', 'Time zone'], choices: () => timezoneOptions.map((value) => ({ value, label: [value.replaceAll('_', ' '), value.replaceAll('_', ' ')] })) },
        toggle('dynamicTitle', ['动态页面标题', 'Dynamic page titles']),
        toggle('watermark', ['显示水印', 'Show watermark']),
        { key: 'watermarkText', type: 'text', label: ['水印文字', 'Watermark text'], maxLength: 100 },
        toggle('checkUpdates', ['检查应用更新', 'Check for app updates']),
        toggle('showCopyPreferences', ['显示复制偏好按钮', 'Show copy preferences button']),
      ],
    },
    {
      key: 'animation', title: ['动画', 'Animations'], fields: [
        toggle('routeProgress', ['页面切换进度条', 'Page progress bar']),
        toggle('routeLoading', ['页面加载动画', 'Page loading indicator']),
        toggle('motion', ['启用页面切换动画', 'Enable page transitions']),
        { key: 'transition', type: 'select', label: ['页面切换动画', 'Page transition'], choices: options(['fade', '淡入淡出', 'Fade'], ['fade-slide', '横向滑动', 'Fade and slide'], ['fade-up', '向上滑动', 'Fade up'], ['fade-down', '向下滑动', 'Fade down']) },
      ],
    },
  ],
}
