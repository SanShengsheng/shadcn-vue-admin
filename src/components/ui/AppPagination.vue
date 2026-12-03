<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { t } from '@/data/locale'

const props = withDefaults(defineProps<{
  total: number
  pageSizes?: readonly number[]
  label?: string
}>(), {
  pageSizes: () => [5, 10, 20],
})

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
const pageCount = computed(() => Math.max(1, Math.ceil(props.total / pageSize.value)))
const currentPage = computed(() => Math.min(pageCount.value, Math.max(1, page.value)))
const firstRecord = computed(() => props.total ? (currentPage.value - 1) * pageSize.value + 1 : 0)
const lastRecord = computed(() => Math.min(currentPage.value * pageSize.value, props.total))
const visiblePages = computed(() => {
  const start = Math.max(1, Math.min(currentPage.value - 2, pageCount.value - 4))
  return Array.from({ length: Math.min(pageCount.value, 5) }, (_, index) => start + index)
})

function changePageSize(size: unknown) {
  if (typeof size === 'number' && props.pageSizes.includes(size) && size !== pageSize.value) {
    pageSize.value = size
    page.value = 1
  }
}
</script>

<template>
  <nav class="app-pagination" :aria-label="label ?? t('分页', 'Pagination')">
    <p class="pagination-range" aria-live="polite">
      {{ total ? t(`${firstRecord}–${lastRecord} 条，共 ${total} 条`, `${firstRecord}–${lastRecord} of ${total}`) : t('共 0 条', '0 items') }}
    </p>
    <div v-if="total" class="pagination-controls">
      <Select :model-value="pageSize" @update:model-value="changePageSize">
        <SelectTrigger class="pagination-size" :aria-label="t('每页条数', 'Items per page')">
          <SelectValue>{{ t(`${pageSize} 条/页`, `${pageSize} per page`) }}</SelectValue>
        </SelectTrigger>
        <SelectContent side="top" align="end">
          <SelectItem v-for="size in pageSizes" :key="size" :value="size">{{ t(`${size} 条/页`, `${size} per page`) }}</SelectItem>
        </SelectContent>
      </Select>
      <div class="pagination-buttons">
        <Button
          class="pagination-arrow"
          variant="outline"
          size="sm"
          type="button"
          :disabled="currentPage <= 1"
          :aria-label="t('上一页', 'Previous page')"
          @click="page = currentPage - 1"
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button
          v-for="number in visiblePages"
          :key="number"
          class="pagination-number"
          variant="ghost"
          size="sm"
          type="button"
          :aria-label="t(`第 ${number} 页`, `Page ${number}`)"
          :aria-current="currentPage === number ? 'page' : undefined"
          @click="page = number"
        >{{ number }}</Button>
        <span class="pagination-position">{{ currentPage }} / {{ pageCount }}</span>
        <Button
          class="pagination-arrow"
          variant="outline"
          size="sm"
          type="button"
          :disabled="currentPage >= pageCount"
          :aria-label="t('下一页', 'Next page')"
          @click="page = currentPage + 1"
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.app-pagination, .pagination-controls, .pagination-buttons {
  display: flex;
  align-items: center;
}

.app-pagination {
  container-type: inline-size;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
  width: 100%;
}

.pagination-range {
  flex: none;
  color: var(--muted-foreground);
  font-size: .8125rem;
}

.pagination-controls { gap: 12px; }
.pagination-buttons { gap: 4px; }
.pagination-controls .pagination-size { min-height: 36px; min-width: 112px; white-space: nowrap; }
.pagination-buttons .pagination-arrow, .pagination-buttons .pagination-number { min-width: 36px; padding: 0; }
.pagination-number[aria-current="page"] { background: var(--accent); color: var(--accent-foreground); }
.pagination-position { display: none; min-width: 32px; color: var(--muted-foreground); font-size: .8125rem; text-align: center; white-space: nowrap; }

@container (max-width: 530px) {
  .pagination-controls { gap: 8px; }
  .pagination-buttons .pagination-number { display: none; }
  .pagination-position { display: inline; }
}

@container (max-width: 340px) {
  .pagination-controls { width: 100%; justify-content: space-between; }
}

@media (pointer: coarse), (max-width: 640px) {
  .pagination-controls .pagination-size { min-height: 44px; }
  .pagination-buttons .pagination-arrow { min-width: 44px; min-height: 44px; }
}
</style>
