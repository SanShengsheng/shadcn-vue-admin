<script setup lang="ts">
import { ChevronRight, Home } from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { appearancePreferences } from '@/data/appearance'
import { t } from '@/data/locale'
import { getMenuTrail } from '@/data/navigation'

defineProps<{ pageLabel: string }>()
const route = useRoute()
const trail = computed(() => getMenuTrail(route.matched[route.matched.length - 1]?.path ?? route.path))
const currentItem = computed(() => trail.value[trail.value.length - 1])
</script>

<template>
  <nav v-if="appearancePreferences.showBreadcrumb && !(appearancePreferences.breadcrumbHideSingle && trail.length <= 1)"
    class="breadcrumbs" :data-background="appearancePreferences.breadcrumbBackground" :aria-label="t('当前位置', 'Breadcrumb')">
    <RouterLink v-if="appearancePreferences.breadcrumbHome" to="/" aria-current-value="false" class="breadcrumb-item breadcrumb-home">
      <Home v-if="appearancePreferences.breadcrumbIcons" :size="15" aria-hidden="true" />
      <span>{{ t('工作空间', 'Workspace') }}</span>
    </RouterLink>
    <ChevronRight v-if="appearancePreferences.breadcrumbHome" :size="14" aria-hidden="true" />
    <template v-for="item in trail.slice(0, -1)" :key="item.key">
      <span class="breadcrumb-item breadcrumb-ancestor">
        <component :is="item.icon" v-if="appearancePreferences.breadcrumbIcons" :size="15" aria-hidden="true" />
        <span>{{ t(item.label, item.labelEn) }}</span>
      </span>
      <ChevronRight :size="14" aria-hidden="true" />
    </template>
    <span class="breadcrumb-item" aria-current="page">
      <component :is="currentItem.icon" v-if="appearancePreferences.breadcrumbIcons && currentItem" :size="15" aria-hidden="true" />
      <span>{{ pageLabel }}</span>
    </span>
  </nav>
</template>

<style scoped>
.breadcrumb-item { display: flex; align-items: center; gap: 5px; min-width: 0; }
.breadcrumb-item > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.breadcrumbs > svg, .breadcrumb-item > svg { flex: none; }
.breadcrumbs > .breadcrumb-ancestor { color: inherit; font-weight: inherit; }
.breadcrumbs[data-background="true"] .breadcrumb-item { padding: 4px 7px; border-radius: 6px; background: var(--muted); }
.breadcrumbs[data-background="true"] [aria-current="page"] { background: var(--accent); color: var(--accent-foreground); }

@container (width < 21rem) {
  .breadcrumbs > :is(.breadcrumb-ancestor, .breadcrumb-ancestor + svg) { display: none; }
}

@container (width < 9.5rem) {
  .breadcrumbs > :is(.breadcrumb-home, .breadcrumb-home + svg) { display: none; }
}
</style>
