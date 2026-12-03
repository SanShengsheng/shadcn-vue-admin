<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import { SelectItem, SelectItemIndicator, SelectItemText, type SelectItemProps } from 'reka-ui'

const props = defineProps<SelectItemProps>()
</script>

<template>
  <SelectItem v-bind="props" data-slot="select-item" class="select-item">
    <span v-if="$slots.leading" class="item-leading" aria-hidden="true"><slot name="leading" /></span>
    <SelectItemText class="item-text"><slot /></SelectItemText>
    <span class="item-check" aria-hidden="true"><SelectItemIndicator as-child><Check :size="16" :stroke-width="2.4" /></SelectItemIndicator></span>
  </SelectItem>
</template>

<style scoped>
.select-item {
  display: flex;
  min-height: 36px;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 7px;
  outline: none;
  font-size: 0.875rem;
  line-height: 1.35;
  cursor: pointer;
  user-select: none;
  transition: color 120ms ease, background-color 120ms ease;
}

.select-item + .select-item { margin-top: 2px; }
.select-item[data-state="checked"] { background: var(--accent); color: var(--accent-foreground); font-weight: 650; }
.select-item[data-highlighted] { background: var(--muted); }
.select-item[data-highlighted][data-state="checked"] { background: var(--secondary); }
.select-item[data-disabled] { opacity: .55; cursor: default; }
.item-leading, .item-check { display: grid; width: 17px; flex: none; place-items: center; color: var(--primary); }
.item-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }

@media (pointer: coarse), (max-width: 640px) {
  .select-item { min-height: 44px; font-size: 1rem; }
}

@media (forced-colors: active) {
  .select-item[data-highlighted] { outline: 2px solid Highlight; outline-offset: -2px; }
}
</style>
