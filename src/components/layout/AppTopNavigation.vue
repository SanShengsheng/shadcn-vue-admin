<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { DropdownMenuContent, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui'
import { RouterLink, useRoute } from 'vue-router'
import NavigationDropdownItems from '@/components/layout/NavigationDropdownItems.vue'
import { appearancePreferences } from '@/data/appearance'
import { t } from '@/data/locale'
import { menuContainsPath, menuGroups, type MenuBranch } from '@/data/navigation'

defineProps<{ split?: boolean; selectedKey?: string }>()
defineEmits<{ 'select-branch': [node: MenuBranch] }>()
const route = useRoute()
const currentPath = computed(() => route.matched[route.matched.length - 1]?.path ?? route.path)
const nodes = menuGroups.flatMap((group) => group.nodes)
</script>

<template>
  <nav class="top-navigation" :aria-label="t('顶部主导航', 'Top navigation')" :data-menu-align="appearancePreferences.headerMenuAlign">
    <template v-for="node in nodes" :key="node.key">
      <button v-if="'children' in node && split" class="top-link" type="button"
        :class="{ 'top-link-active': selectedKey === node.key }" :aria-pressed="selectedKey === node.key"
        @click="$emit('select-branch', node)">
        <component :is="node.icon" :size="17" aria-hidden="true" />
        <span>{{ t(node.label, node.labelEn) }}</span>
      </button>
      <DropdownMenuRoot v-else-if="'children' in node" :modal="false">
        <DropdownMenuTrigger class="top-link" :class="{ 'top-link-active': menuContainsPath(node, currentPath) }">
          <component :is="node.icon" :size="17" aria-hidden="true" />
          <span>{{ t(node.label, node.labelEn) }}</span>
          <ChevronDown :size="14" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent class="menu-content" :data-nav-style="appearancePreferences.navStyle" align="start" :side-offset="8" :collision-padding="12">
            <NavigationDropdownItems :nodes="node.children" />
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
      <RouterLink v-else :to="node.path" class="top-link" exact-active-class="top-link-active">
        <component :is="node.icon" :size="17" aria-hidden="true" />
        <span>{{ t(node.label, node.labelEn) }}</span>
      </RouterLink>
    </template>
  </nav>
</template>

<style scoped>
.top-link[data-state="open"] { background: var(--accent); color: var(--accent-foreground); }
.top-link:focus-visible { outline-offset: -2px; }
</style>
