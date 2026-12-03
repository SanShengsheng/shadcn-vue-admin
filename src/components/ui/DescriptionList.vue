<script setup lang="ts">
withDefaults(defineProps<{
  items: readonly { label: string; value: string | number }[]
  columns?: 1 | 2 | 3
}>(), { columns: 2 })
</script>

<template>
  <dl class="description-list" :style="{ '--description-columns': columns }">
    <div v-for="(item, index) in items" :key="`${item.label}-${index}`" class="description-field">
      <dt>{{ item.label }}</dt>
      <dd><slot name="value" :item="item">{{ item.value }}</slot></dd>
    </div>
  </dl>
</template>

<style scoped>
.description-list {
  display: grid;
  grid-template-columns: repeat(var(--description-columns), minmax(0, 1fr));
  gap: 1px;
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--border);
}

.description-field {
  display: grid;
  align-content: center;
  gap: 5px;
  min-width: 0;
  min-height: 64px;
  padding: 12px 15px;
  background: var(--card);
  overflow-wrap: anywhere;
}

.description-field dt { color: var(--muted-foreground); font-size: .8rem; }
.description-field dd { margin: 0; color: var(--foreground); font-size: .875rem; font-weight: 600; }

@media (max-width: 560px) {
  .description-list { grid-template-columns: 1fr; }
  .description-field { min-height: 56px; }
}
</style>
