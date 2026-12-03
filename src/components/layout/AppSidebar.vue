<script setup lang="ts">
import { computed, provide, reactive } from 'vue'
import { ChevronsUpDown, Layers3, PanelLeftClose, PanelLeftOpen, Pin, PinOff } from 'lucide-vue-next'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui'
import { RouterLink } from 'vue-router'
import SidebarNavItem from './SidebarNavItem.vue'
import { sidebarBranches } from './sidebarBranches'
import { appearancePreferences } from '@/data/appearance'
import { appName } from '@/data/branding'
import { locale, t } from '@/data/locale'
import { menuGroups, type MenuBranch, type MenuGroup, type MenuNode } from '@/data/navigation'
import { workspacePreferences } from '@/data/preferences'

const props = withDefaults(defineProps<{
  desktop?: boolean
  compact?: boolean
  rail?: boolean
  secondary?: boolean
  noBrand?: boolean
  collapsed?: boolean
  collapseControl?: boolean
  groups?: readonly MenuGroup[]
  selectedKey?: string
}>(), { groups: () => menuGroups })
defineEmits<{ navigate: []; 'select-branch': [node: MenuBranch]; 'preview-branch': [node: MenuNode]; collapse: []; pin: [] }>()
const brandLogo = `${import.meta.env.BASE_URL}favicon.svg`
const pinned = computed(() => appearancePreferences.sidebarPinned && !props.collapsed)
provide(sidebarBranches, reactive<Record<string, string>>({}))
</script>

<template>
  <div class="sidebar-inner" :class="{ 'sidebar-rail': rail, 'sidebar-secondary': secondary, 'sidebar-without-brand': noBrand }"
    :data-compact="compact || rail" :data-collapsed-labels="appearancePreferences.sidebarCollapsedLabels"
    :data-nav-style="appearancePreferences.navStyle">
    <RouterLink v-if="!noBrand && !secondary" class="brand" to="/" :title="appName" :aria-label="t(`${appName} 首页`, `${appName} home`)" @click="$emit('navigate')">
      <img class="brand-mark" :src="brandLogo" width="40" height="40" alt="" />
      <span class="brand-copy">
        <strong>{{ appName }}</strong>
        <span v-if="locale === 'zh-CN'">后台管理模板</span>
      </span>
    </RouterLink>

    <nav class="side-nav" :aria-label="secondary ? t('子菜单', 'Subnavigation') : t('主导航', 'Main navigation')">
      <section v-for="group in groups" :key="group.key" class="nav-group">
        <div class="nav-label" :title="t(group.label, group.labelEn)">{{ t(group.label, group.labelEn) }}</div>
        <ul class="nav-list">
          <SidebarNavItem
            v-for="node in group.nodes" :key="node.key"
            :node="node" :parent-key="group.key" :compact="compact && !rail" :rail="rail" :selected-key="selectedKey"
            @navigate="$emit('navigate')" @select-branch="$emit('select-branch', $event)" @preview-branch="$emit('preview-branch', $event)"
          />
        </ul>
      </section>
    </nav>

    <div v-if="!secondary" class="sidebar-footer">
      <div v-if="desktop && (collapseControl || appearancePreferences.sidebarPinButton)" class="sidebar-controls">
        <button v-if="collapseControl" class="sidebar-control" type="button"
          :aria-label="collapsed ? t('展开侧边栏', 'Expand sidebar') : t('折叠侧边栏', 'Collapse sidebar')"
          :title="collapsed ? t('展开侧边栏', 'Expand sidebar') : t('折叠侧边栏', 'Collapse sidebar')" @click="$emit('collapse')">
          <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" :size="16" aria-hidden="true" />
        </button>
        <button v-if="appearancePreferences.sidebarPinButton" class="sidebar-control" type="button"
          :aria-label="pinned ? t('取消固定侧边栏', 'Unpin sidebar') : t('固定侧边栏', 'Pin sidebar')"
          :title="pinned ? t('取消固定侧边栏', 'Unpin sidebar') : t('固定侧边栏', 'Pin sidebar')"
          :aria-pressed="pinned"
          @click="$emit('pin')">
          <component :is="pinned ? PinOff : Pin" :size="16" aria-hidden="true" />
        </button>
      </div>
      <DropdownMenuRoot>
        <DropdownMenuTrigger
          class="workspace-switch"
          :aria-label="t(`当前工作空间 ${workspacePreferences.workspaceName}`, `Current workspace: ${workspacePreferences.workspaceName}`)"
          :title="workspacePreferences.workspaceName"
        >
          <span class="workspace-icon"><Layers3 :size="17" aria-hidden="true" /></span>
          <span class="workspace-copy"><strong>{{ workspacePreferences.workspaceName }}</strong><small>{{ t('运营工作空间', 'Operations workspace') }}</small></span>
          <ChevronsUpDown class="workspace-chevron" :size="15" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent class="menu-content workspace-menu" side="top" align="start" :side-offset="8" :collision-padding="10">
            <DropdownMenuLabel class="menu-label">{{ t('当前工作空间', 'Current workspace') }}</DropdownMenuLabel>
            <DropdownMenuItem as-child class="menu-item" @select="$emit('navigate')">
              <RouterLink to="/settings"><Layers3 :size="16" /> {{ t('工作空间设置', 'Workspace settings') }}</RouterLink>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
    </div>
  </div>
</template>

<style scoped>
.workspace-copy strong {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
