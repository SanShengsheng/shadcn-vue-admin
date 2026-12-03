<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import { SelectIcon, SelectTrigger, type SelectTriggerProps } from 'reka-ui'

const props = defineProps<SelectTriggerProps>()
</script>

<template>
  <SelectTrigger v-bind="props" data-slot="select-trigger" class="select-trigger">
    <span v-if="$slots.leading" class="select-leading" data-slot="select-leading" aria-hidden="true"><slot name="leading" /></span>
    <span class="select-label"><slot /></span>
    <SelectIcon as-child>
      <ChevronDown class="select-chevron" :size="16" aria-hidden="true" />
    </SelectIcon>
  </SelectTrigger>
</template>

<style scoped>
.select-trigger {
  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  align-items: center;
  gap: 8px;
  padding: 8px 11px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--card);
  color: var(--foreground);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.45;
  text-align: start;
  transition: border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease;
}

.select-trigger:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--primary) 36%, var(--border));
}

.select-trigger:focus-visible,
.select-trigger[data-state="open"] {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 15%, transparent);
  outline: 2px solid transparent;
}

.select-trigger:disabled { opacity: .55; }
.select-trigger[data-placeholder] { color: var(--muted-foreground); }
.select-leading, .select-chevron { flex: none; color: var(--muted-foreground); }
.select-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.select-chevron { transition: transform 160ms ease, color 160ms ease; }
.select-trigger[data-state="open"] .select-chevron { transform: rotate(180deg); color: var(--primary); }

@media (pointer: coarse), (max-width: 640px) {
  .select-trigger { min-height: 44px; font-size: 1rem; }
}

@media (forced-colors: active) {
  .select-trigger:focus-visible { outline: 2px solid Highlight; }
}
</style>
