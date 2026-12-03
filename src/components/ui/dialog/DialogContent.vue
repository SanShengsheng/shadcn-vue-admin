<script setup lang="ts">
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, type DialogContentEmits, type DialogContentProps, useForwardPropsEmits } from 'reka-ui'
import { X } from 'lucide-vue-next'
import { computed } from 'vue'
import { appearancePreferences } from '@/data/appearance'
import { t } from '@/data/locale'
import { cn } from '@/lib/utils'

const props = defineProps<DialogContentProps & { class?: string; hideClose?: boolean }>()
const emit = defineEmits<DialogContentEmits>()
const contentProps = computed(() => {
  const { class: _class, hideClose: _hideClose, ...content } = props
  return content
})
const forwarded = useForwardPropsEmits(contentProps, emit)

function handleEscape(event: KeyboardEvent) {
  if (!appearancePreferences.shortcuts || !appearancePreferences.shortcutEscape) event.preventDefault()
}
</script>

<template>
  <DialogPortal>
    <DialogOverlay class="dialog-overlay" />
    <DialogContent v-bind="forwarded" data-slot="dialog-content" :class="cn('dialog-content', props.class)" @escape-key-down="handleEscape">
      <slot />
      <DialogClose v-if="!hideClose" class="dialog-close" :aria-label="t('关闭', 'Close')">
        <X :size="19" aria-hidden="true" />
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
