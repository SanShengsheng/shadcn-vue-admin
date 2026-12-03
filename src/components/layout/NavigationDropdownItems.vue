<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import {
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from 'reka-ui'
import { RouterLink, useRoute } from 'vue-router'
import { appearancePreferences } from '@/data/appearance'
import { t } from '@/data/locale'
import { menuContainsPath, type MenuNode } from '@/data/navigation'

defineProps<{ nodes: readonly MenuNode[] }>()

const route = useRoute()
const currentPath = computed(() => route.matched[route.matched.length - 1]?.path ?? route.path)
</script>

<template>
  <template v-for="node in nodes" :key="node.key">
    <DropdownMenuSub v-if="'children' in node">
      <DropdownMenuSubTrigger class="menu-item" :class="{ 'navigation-menu-active': menuContainsPath(node, currentPath) }">
        <component :is="node.icon" :size="16" aria-hidden="true" />
        <span>{{ t(node.label, node.labelEn) }}</span>
        <ChevronRight class="navigation-menu-chevron" :size="15" aria-hidden="true" />
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent class="menu-content" :data-nav-style="appearancePreferences.navStyle" :side-offset="6" :collision-padding="12">
          <NavigationDropdownItems :nodes="node.children" />
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
    <DropdownMenuItem v-else as-child class="menu-item">
      <RouterLink :to="node.path" exact-active-class="navigation-menu-active">
        <component :is="node.icon" :size="16" aria-hidden="true" />
        <span>{{ t(node.label, node.labelEn) }}</span>
      </RouterLink>
    </DropdownMenuItem>
  </template>
</template>

<style scoped>
.navigation-menu-chevron { margin-inline-start: auto; }
.menu-item[data-state="open"], .navigation-menu-active { background: var(--accent); color: var(--accent-foreground); }
</style>
