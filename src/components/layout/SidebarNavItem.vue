<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
import { DropdownMenuContent, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui'
import { computed, inject, ref, useId, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { t } from '@/data/locale'
import { appearancePreferences } from '@/data/appearance'
import { menuContainsPath, type MenuBranch, type MenuNode } from '@/data/navigation'
import NavigationDropdownItems from './NavigationDropdownItems.vue'
import { sidebarBranches } from './sidebarBranches'

const props = defineProps<{ node: MenuNode; parentKey: string; compact?: boolean; rail?: boolean; selectedKey?: string }>()
const label = computed(() => t(props.node.label, props.node.labelEn))
const emit = defineEmits<{ navigate: []; 'select-branch': [node: MenuBranch]; 'preview-branch': [node: MenuNode] }>()
const route = useRoute()
const currentPath = computed(() => route.matched[route.matched.length - 1]?.path ?? route.path)
const active = computed(() => menuContainsPath(props.node, currentPath.value))
const branches = inject(sidebarBranches, {})
const localOpen = ref('children' in props.node && props.node.defaultOpen === true)
const open = computed(() => appearancePreferences.navAccordion ? branches[props.parentKey] === props.node.key : localOpen.value)
const childListId = useId()

function toggle() {
  localOpen.value = !open.value
  if (localOpen.value) branches[props.parentKey] = props.node.key
  else if (branches[props.parentKey] === props.node.key) delete branches[props.parentKey]
}

watch([currentPath, () => appearancePreferences.navAccordion], () => {
  if (!('children' in props.node)) return
  if (active.value || (!branches[props.parentKey] && localOpen.value)) {
    branches[props.parentKey] = props.node.key
    localOpen.value = true
  }
}, { immediate: true })
</script>

<template>
  <li @pointerenter="rail && $event.pointerType === 'mouse' && emit('preview-branch', node)">
    <template v-if="'children' in node">
      <button v-if="rail" type="button" class="nav-link nav-branch"
        :class="{ 'nav-branch-active': selectedKey === node.key }" :title="label" :aria-pressed="selectedKey === node.key"
        @click="emit('select-branch', node)">
        <component :is="node.icon" :size="19" :stroke-width="1.8" aria-hidden="true" />
        <span>{{ label }}</span>
      </button>
      <DropdownMenuRoot v-else-if="compact" :modal="false">
        <DropdownMenuTrigger
          class="nav-link nav-branch nav-branch-compact"
          :class="{ 'nav-branch-active': active }" :title="label"
        >
          <component :is="node.icon" :size="19" :stroke-width="1.8" aria-hidden="true" />
          <span>{{ label }}</span>
          <ChevronRight class="nav-chevron" :size="13" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent class="menu-content sidebar-navigation-menu" :data-nav-style="appearancePreferences.navStyle" side="right" align="start" :side-offset="10" :collision-padding="10">
            <DropdownMenuLabel class="menu-label">{{ label }}</DropdownMenuLabel>
            <NavigationDropdownItems :nodes="node.children" />
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
      <template v-else>
        <button
          type="button" class="nav-link nav-branch" :class="{ 'nav-branch-active': active }"
          :aria-expanded="open" :aria-controls="childListId" :title="label" @click="toggle"
        >
          <component :is="node.icon" :size="19" :stroke-width="1.8" aria-hidden="true" />
          <span>{{ label }}</span>
          <ChevronRight class="nav-chevron" :size="15" aria-hidden="true" />
        </button>
        <ul v-show="open" :id="childListId" class="nav-list nav-children">
          <SidebarNavItem v-for="child in node.children" :key="child.key" :node="child" :parent-key="node.key" @navigate="emit('navigate')" />
        </ul>
      </template>
    </template>
    <RouterLink
      v-else :to="node.path" :title="label" class="nav-link"
      exact-active-class="nav-link-active" @click="emit('navigate')"
    >
      <component :is="node.icon" :size="19" :stroke-width="1.8" aria-hidden="true" />
      <span>{{ label }}</span>
    </RouterLink>
  </li>
</template>
