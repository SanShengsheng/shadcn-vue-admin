<script setup lang="ts">
import { ChevronDown, ChevronUp } from 'lucide-vue-next'
import {
  SelectContent, SelectPortal, SelectScrollDownButton, SelectScrollUpButton, SelectViewport,
  useForwardPropsEmits, type SelectContentEmits, type SelectContentProps,
} from 'reka-ui'

const props = withDefaults(defineProps<SelectContentProps>(), {
  align: 'start',
  position: 'popper',
  sideOffset: 7,
  collisionPadding: 12,
})
const emit = defineEmits<SelectContentEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <SelectPortal>
    <SelectContent v-bind="forwarded" data-slot="select-content" class="select-content">
      <SelectScrollUpButton class="select-scroll"><ChevronUp :size="15" aria-hidden="true" /></SelectScrollUpButton>
      <SelectViewport class="select-viewport"><slot /></SelectViewport>
      <SelectScrollDownButton class="select-scroll"><ChevronDown :size="15" aria-hidden="true" /></SelectScrollDownButton>
    </SelectContent>
  </SelectPortal>
</template>

<style>
.select-content {
  --select-shift: -5px;
  z-index: 60;
  width: max-content;
  min-width: min(max(10rem, var(--reka-select-trigger-width, 0px)), calc(100vw - 24px));
  max-width: calc(100vw - 24px);
  max-height: min(17rem, var(--reka-select-content-available-height, 70vh));
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--popover);
  box-shadow: 0 12px 30px #17213b24, 0 2px 7px #17213b0e;
  color: var(--popover-foreground);
  transform-origin: var(--reka-select-content-transform-origin, top center);
}

.select-content[data-side="top"] { --select-shift: 5px; }
.select-viewport { min-width: 0; min-height: 0; padding: 5px; overscroll-behavior: contain; }
.select-scroll { display: grid; flex: none; min-height: 23px; place-items: center; color: var(--muted-foreground); }

@media (prefers-reduced-motion: no-preference) {
  .select-content[data-state="open"] { animation: select-enter 170ms var(--motion-enter-ease, cubic-bezier(.2, .75, .3, 1)) both; }
  .select-content[data-state="closed"] { animation: select-exit 110ms var(--motion-exit-ease, ease-in) both; pointer-events: none; }
}

@keyframes select-enter {
  from { opacity: 0; transform: translateY(var(--select-shift)) scale(.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes select-exit {
  from { opacity: 1; transform: translateY(0) scale(1); }
  to { opacity: 0; transform: translateY(var(--select-shift)) scale(.98); }
}
</style>
