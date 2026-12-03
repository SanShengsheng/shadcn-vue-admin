<script setup lang="ts">
import { FileText, Pencil } from 'lucide-vue-next'
import type { Component } from 'vue'
import { Button } from '@/components/ui/button'
import DescriptionList from '@/components/ui/DescriptionList.vue'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { t } from '@/data/locale'

withDefaults(defineProps<{
  entity: string
  name: string
  status: string
  statusTone?: string
  icon?: Component
  items: readonly { label: string; value: string | number }[]
}>(), { statusTone: 'gray' })

const open = defineModel<boolean>('open', { required: true })
defineEmits<{ edit: []; closeAutoFocus: [event: Event] }>()
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="record-drawer" @close-auto-focus="$emit('closeAutoFocus', $event)">
      <header class="record-drawer-header">
        <DialogTitle class="dialog-title">{{ t(`${entity}详情`, `${entity} details`) }}</DialogTitle>
        <DialogDescription class="dialog-description">{{ t(`查看${entity}资料与当前状态。`, `View ${entity.toLowerCase()} information and current status.`) }}</DialogDescription>
      </header>
      <div class="record-drawer-body">
        <div class="record-drawer-summary">
          <span class="record-drawer-icon"><component :is="icon || FileText" :size="22" aria-hidden="true" /></span>
          <strong>{{ name }}</strong>
          <span class="record-drawer-status" :data-tone="statusTone">{{ status }}</span>
        </div>
        <DescriptionList :items="items" />
      </div>
      <footer class="record-drawer-footer">
        <DialogClose as-child><Button variant="outline" type="button">{{ t('返回列表', 'Back to list') }}</Button></DialogClose>
        <Button type="button" @click="$emit('edit')"><Pencil aria-hidden="true" />{{ t(`编辑${entity}`, `Edit ${entity.toLowerCase()}`) }}</Button>
      </footer>
    </DialogContent>
  </Dialog>
</template>

<style>
.dialog-content.record-drawer {
  inset: 0 0 0 auto;
  display: flex;
  flex-direction: column;
  width: min(100%, 430px);
  height: 100vh;
  height: 100dvh;
  max-height: none;
  padding: 0;
  overflow: hidden;
  border-width: 0 0 0 1px;
  border-radius: 0;
  transform: none;
}

.record-drawer .dialog-close {
  top: calc(13px + env(safe-area-inset-top));
  right: max(13px, env(safe-area-inset-right));
  min-width: 44px;
  min-height: 44px;
}
</style>

<style scoped>
.record-drawer-header {
  padding: calc(19px + env(safe-area-inset-top)) max(19px, env(safe-area-inset-right)) 18px max(19px, env(safe-area-inset-left));
  border-bottom: 1px solid var(--border);
}

.record-drawer-body {
  display: grid;
  grid-template-rows: auto auto;
  align-content: start;
  gap: 18px;
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 19px max(19px, env(safe-area-inset-right)) 19px max(19px, env(safe-area-inset-left));
}

.record-drawer-summary {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 11px;
  padding: 13px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--muted);
}

.record-drawer-summary strong { font-size: 1rem; overflow-wrap: anywhere; }

.record-drawer-icon {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 10px;
  background: var(--accent);
  color: var(--accent-foreground);
}

.record-drawer-status {
  --status-ink: var(--muted-foreground);
  --status-soft: var(--muted);
  padding: 3px 8px;
  border-radius: 7px;
  background: var(--status-soft);
  color: var(--status-ink);
  font-size: .75rem;
  font-weight: 650;
  white-space: nowrap;
}

.record-drawer-status[data-tone="green"] { --status-ink: var(--ios-green-ink); --status-soft: var(--ios-green-soft); }
.record-drawer-status[data-tone="amber"] { --status-ink: var(--ios-yellow-ink); --status-soft: var(--ios-yellow-soft); }
.record-drawer-status[data-tone="orange"] { --status-ink: var(--ios-orange-ink); --status-soft: var(--ios-orange-soft); }
.record-drawer-status[data-tone="blue"] { --status-ink: var(--ios-blue-ink); --status-soft: var(--ios-blue-soft); }
.record-drawer-status[data-tone="red"] { --status-ink: var(--ios-red-ink); --status-soft: var(--ios-red-soft); }

.record-drawer-footer {
  display: flex;
  flex: none;
  justify-content: flex-end;
  gap: 8px;
  padding: 13px max(19px, env(safe-area-inset-right)) calc(13px + env(safe-area-inset-bottom)) max(19px, env(safe-area-inset-left));
  border-top: 1px solid var(--border);
}

.record-drawer-footer button { min-height: 44px; }
</style>
