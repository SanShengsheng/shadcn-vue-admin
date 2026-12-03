<script setup lang="ts">
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-vue-next'
import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { type WidgetId, type WidgetPosition } from '@/data/appearance'
import { t } from '@/data/locale'
import type { Copy } from './appearanceSections'

interface Widget {
  id: WidgetId
  position: WidgetPosition
}

const props = defineProps<{ widgets: readonly Readonly<Widget>[] }>()
const emit = defineEmits<{ change: [widgets: Widget[]] }>()
const dragging = ref<WidgetId | null>(null)

const names: Record<WidgetId, Copy> = {
  search: ['全局搜索', 'Search'],
  preferences: ['界面偏好', 'Preferences'],
  theme: ['主题切换', 'Theme'],
  language: ['语言切换', 'Language'],
  timezone: ['时区', 'Time zone'],
  fullscreen: ['全屏', 'Full screen'],
  refresh: ['刷新页面', 'Refresh'],
  notifications: ['通知', 'Notifications'],
  lock: ['锁定屏幕', 'Lock screen'],
  logout: ['退出工作台', 'Sign out'],
}

const positions: Record<WidgetPosition, Copy> = {
  auto: ['自动', 'Auto'],
  header: ['顶栏', 'Header'],
  profile: ['用户菜单', 'User menu'],
  floating: ['悬浮', 'Floating'],
  hidden: ['隐藏', 'Hidden'],
}
const standardPositions = ['header', 'profile', 'hidden'] as const
const preferencePositions = ['auto', 'header', 'profile', 'floating', 'hidden'] as const

function updatePosition(id: WidgetId, event: Event) {
  const target = event.target as HTMLSelectElement
  const choices = id === 'preferences' ? preferencePositions : standardPositions
  const position = choices.find((item) => item === target.value)
  if (position) emit('change', props.widgets.map((widget) => widget.id === id ? { id, position } : widget))
}

function move(from: number, to: number) {
  if (from < 0 || to < 0 || from === to || to >= props.widgets.length) return
  const widgets = [...props.widgets]
  widgets.splice(to, 0, ...widgets.splice(from, 1))
  emit('change', widgets)
}

function startDrag(id: WidgetId, event: DragEvent) {
  if (!event.dataTransfer) return
  dragging.value = id
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', id)
}

function drop(to: number) {
  move(props.widgets.findIndex((widget) => widget.id === dragging.value), to)
  dragging.value = null
}
</script>

<template>
  <p class="widget-hint">{{ t('拖动或使用箭头调整顺序。', 'Drag or use the arrows to reorder widgets.') }}</p>
  <ol class="widget-list">
    <li
      v-for="(widget, index) in widgets" :key="widget.id" class="widget-row"
      :data-dragging="dragging === widget.id || undefined" @dragover.prevent @drop.prevent="drop(index)"
    >
      <span class="widget-name">
        <span class="widget-grip" draggable="true" aria-hidden="true" @dragstart="startDrag(widget.id, $event)" @dragend="dragging = null"><GripVertical :size="15" /></span>
        {{ t(...names[widget.id]) }}
      </span>
      <select
        class="widget-position" :value="widget.position"
        :aria-label="t(names[widget.id][0] + '的位置', names[widget.id][1] + ' placement')"
        @change="updatePosition(widget.id, $event)"
      >
        <option v-for="position in widget.id === 'preferences' ? preferencePositions : standardPositions" :key="position" :value="position">
          {{ t(...positions[position]) }}
        </option>
      </select>
      <div class="widget-order">
        <Button variant="ghost" size="icon" :disabled="index === 0" :aria-label="t('上移' + names[widget.id][0], 'Move ' + names[widget.id][1] + ' up')" @click="move(index, index - 1)"><ArrowUp aria-hidden="true" /></Button>
        <Button variant="ghost" size="icon" :disabled="index === widgets.length - 1" :aria-label="t('下移' + names[widget.id][0], 'Move ' + names[widget.id][1] + ' down')" @click="move(index, index + 1)"><ArrowDown aria-hidden="true" /></Button>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.widget-hint { margin: 0 0 7px; color: var(--muted-foreground); font-size: .75rem; }
.widget-list { margin: 0; padding: 0; list-style: none; }
.widget-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 7rem) auto; align-items: center; gap: 7px; min-height: 47px; padding-block: 5px; }
.widget-row + .widget-row { border-top: 1px solid var(--border); }
.widget-row[data-dragging="true"] { opacity: .55; }
.widget-name { display: flex; align-items: center; gap: 6px; color: var(--foreground); font-size: .8125rem; overflow-wrap: anywhere; }
.widget-grip { flex: none; color: var(--muted-foreground); cursor: grab; }
.widget-position { min-width: 0; min-height: 32px; padding: 5px; border: 1px solid var(--input); border-radius: 7px; background: var(--card); color: var(--foreground); font-size: .75rem; }
.widget-order { display: flex; }
.widget-order button { width: 28px; height: 32px; }
@media (max-width: 390px) {
  .widget-row { grid-template-columns: minmax(0, 1fr) minmax(0, 5.5rem) auto; gap: 5px; }
  .widget-name { gap: 3px; }
  .widget-order button { width: 25px; }
}
</style>
