<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <header class="page-heading">
    <div class="heading-copy">
      <h1>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
    <slot name="actions" />
  </header>
</template>

<style scoped>
.page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.heading-copy { min-width: 0; }
.heading-copy h1 { color: var(--foreground); font-size: clamp(1.65rem, 2.5vw, 2rem); font-weight: 750; line-height: 1.23; letter-spacing: -.025em; }
.heading-copy p { margin-top: 8px; color: var(--muted-foreground); font-size: 15px; line-height: 1.55; }
@media (max-width: 767px) {
  .page-heading { flex-direction: column; align-items: flex-start; gap: 13px; }
  .heading-copy p { margin-top: 6px; font-size: 14px; }
}
</style>
