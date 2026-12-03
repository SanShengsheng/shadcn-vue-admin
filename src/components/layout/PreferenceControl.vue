<script setup lang="ts">
import { Check, Monitor, Moon, Sun } from 'lucide-vue-next'
import { RadioGroupItem, RadioGroupRoot, SwitchRoot, SwitchThumb } from 'reka-ui'
import { useId } from 'vue'

type Value = boolean | number | string
const props = defineProps<{
  label: string
  value: Value
  type: 'switch' | 'select' | 'text' | 'number' | 'color' | 'cards' | 'swatches'
  hint?: string
  options?: readonly { label: string; value: string | number; color?: string }[]
  min?: number
  max?: number
  step?: number
  maxLength?: number
  disabled?: boolean
  layoutPreview?: boolean
}>()
const emit = defineEmits<{ change: [value: Value] }>()
const id = useId()
const themeIcons: Partial<Record<string | number, typeof Sun>> = { light: Sun, dark: Moon, system: Monitor }

function select(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const option = props.options?.find((item) => String(item.value) === value)
  if (option) emit('change', option.value)
}

function updateValue(event: Event) {
  const input = event.target as HTMLInputElement
  if (props.type === 'number') {
    if (Number.isFinite(input.valueAsNumber)) {
      const number = Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, input.valueAsNumber))
      input.value = String(number)
      emit('change', number)
    } else input.value = String(props.value)
    return
  }
  emit('change', input.value)
}
</script>

<template>
  <div :class="['preference-control', { 'preference-control-stacked': type === 'cards' || type === 'swatches', 'preference-control-disabled': disabled }]">
    <div class="preference-caption">
      <label :id="`${id}-label`" :for="id">{{ label }}</label>
      <small v-if="hint" :id="`${id}-hint`">{{ hint }}</small>
    </div>

    <SwitchRoot
      v-if="type === 'switch'" :id="id" :model-value="Boolean(value)" :disabled="disabled" class="preference-switch"
      :aria-labelledby="`${id}-label`" :aria-describedby="hint ? `${id}-hint` : undefined"
      @update:model-value="emit('change', $event)"
    >
      <SwitchThumb class="preference-switch-thumb" />
    </SwitchRoot>

    <RadioGroupRoot
      v-else-if="type === 'cards' || type === 'swatches'" :id="id" :model-value="typeof value === 'boolean' ? undefined : value" :disabled="disabled"
      :aria-labelledby="`${id}-label`" :aria-describedby="hint ? `${id}-hint` : undefined"
      :class="['preference-choices', { 'preference-colors': type === 'swatches' }]"
      @update:model-value="typeof $event === 'string' || typeof $event === 'number' ? emit('change', $event) : undefined"
    >
      <RadioGroupItem
        v-for="choice in options" :key="choice.value" :value="choice.value" class="preference-choice"
        :title="choice.label"
      >
        <span v-if="layoutPreview" class="layout-preview" :data-layout-preview="choice.value" aria-hidden="true">
          <span class="layout-preview-header"><i /><i /><i /></span>
          <span class="layout-preview-side"><i /><i /><i /></span>
          <span class="layout-preview-sub"><i /><i /></span>
          <span class="layout-preview-main"><i /><i /></span>
        </span>
        <component :is="themeIcons[choice.value]" v-if="type === 'cards' && !layoutPreview" :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span v-if="type === 'swatches'" class="preference-swatch" :style="{ '--swatch': choice.color }" aria-hidden="true">
          <Check v-if="choice.value === value" :size="14" :stroke-width="2.4" />
        </span>
        <span>{{ choice.label }}</span>
      </RadioGroupItem>
    </RadioGroupRoot>

    <select
      v-else-if="type === 'select'" :id="id" :value="String(value)" :disabled="disabled" class="preference-input"
      :aria-describedby="hint ? `${id}-hint` : undefined" @change="select"
    >
      <option v-for="choice in options" :key="choice.value" :value="String(choice.value)">{{ choice.label }}</option>
    </select>

    <input
      v-else :id="id" :type="type" :value="String(value)" :min="min" :max="max" :step="step" :maxlength="maxLength"
      :disabled="disabled" :class="['preference-input', { 'preference-color-input': type === 'color' }]"
      :aria-describedby="hint ? `${id}-hint` : undefined"
      @input="type === 'color' && updateValue($event)" @change="type !== 'color' && updateValue($event)"
      @keydown.enter="type === 'color' ? undefined : ($event.currentTarget as HTMLInputElement).blur()"
    />
  </div>
</template>

<style scoped>
.preference-control { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 9px 14px; min-height: 49px; padding-block: 7px; }
.preference-control + .preference-control { border-top: 1px solid var(--border); }
.preference-control-stacked { grid-template-columns: minmax(0, 1fr); padding-block: 9px 12px; }
.preference-control-disabled { opacity: .6; }
.preference-caption label { display: block; color: var(--foreground); font-size: .875rem; font-weight: 570; }
.preference-caption small { display: block; margin-top: 2px; color: var(--muted-foreground); font-size: .75rem; line-height: 1.45; }
.preference-input {
  width: min(11.5rem, 42vw);
  min-width: 0;
  min-height: 36px;
  padding: 6px 9px;
  border: 1px solid var(--input);
  border-radius: 8px;
  background: var(--card);
  color: var(--foreground);
  font-size: .8125rem;
}
.preference-input[type="number"] { width: 5.5rem; }
.preference-color-input { width: 3.5rem; padding: 4px 6px; cursor: pointer; }
.preference-switch { display: flex; width: 40px; height: 24px; align-items: center; padding: 2px; border: 1px solid var(--input); border-radius: 99px; background: var(--muted); transition: background-color 140ms, border-color 140ms; }
.preference-switch[data-state="checked"] { border-color: var(--primary-action); background: var(--primary-action); }
.preference-switch-thumb { width: 18px; height: 18px; border-radius: 50%; background: white; box-shadow: 0 1px 4px #0f183a30; transition: transform 140ms; }
.preference-switch[data-state="checked"] .preference-switch-thumb { transform: translateX(16px); }
.preference-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.preference-colors { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.preference-choice { display: flex; min-width: 0; min-height: 40px; flex-direction: column; align-items: center; justify-content: start; gap: 5px; padding: 7px 3px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); color: var(--foreground); font-size: .75rem; text-align: center; overflow-wrap: anywhere; }
.preference-choice:hover, .preference-choice[data-state="checked"] { border-color: var(--primary); background: var(--accent); color: var(--accent-foreground); }
.preference-choice[data-state="checked"] { font-weight: 680; }
.preference-swatch { display: grid; width: 23px; height: 23px; place-items: center; border: 1px solid #ffffff6a; border-radius: 50%; background: var(--swatch, conic-gradient(#e54a73, #f59832, #19a980, #6162ec, #e54a73)); box-shadow: 0 0 0 1px #111b3229; color: white; text-shadow: 0 1px 2px #111; }
.preference-swatch svg { filter: drop-shadow(0 1px 1px #0008); }
.layout-preview { display: grid; width: calc(100% - 6px); height: 42px; grid-template: 'side head' 9px 'side main' 1fr / 25% 1fr; border: 1px solid var(--border); border-radius: 5px; background: var(--page-bg); overflow: hidden; }
.layout-preview-header { grid-area: head; display: flex; align-items: center; gap: 4px; padding-inline: 5px; background: var(--card); border-bottom: 1px solid var(--border); }
.layout-preview-side, .layout-preview-sub { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 5px 2px; background: #1b2740; }
.layout-preview-side { grid-area: side; }
.layout-preview-sub { grid-area: sub; display: none; background: var(--muted); border-inline-end: 1px solid var(--border); }
.layout-preview-side i, .layout-preview-sub i, .layout-preview-header i { width: 58%; min-width: 2px; height: 3px; border-radius: 2px; background: #90a0bf99; }
.layout-preview-header i { width: 8px; }
.layout-preview-side i:first-child, .layout-preview-sub i:first-child { background: #9e94ff; }
.layout-preview-main { grid-area: main; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; padding: 5px; }
.layout-preview-main i { border: 1px solid var(--border); border-radius: 3px; background: var(--card); }
.layout-preview[data-layout-preview="compact"] { grid-template-columns: 13% 1fr; }
.layout-preview[data-layout-preview="top"] { grid-template: 'head' 10px 'main' 1fr / 1fr; }
.layout-preview[data-layout-preview="top"] .layout-preview-side { display: none; }
.layout-preview[data-layout-preview="content-only"] { grid-template: 'main' 1fr / 1fr; }
.layout-preview[data-layout-preview="content-only"] :is(.layout-preview-side, .layout-preview-header) { display: none; }
.layout-preview[data-layout-preview="two-column"] { grid-template: 'side sub head' 9px 'side sub main' 1fr / 14% 20% 1fr; }
.layout-preview[data-layout-preview="header-sidebar"] { grid-template: 'head head' 9px 'side main' 1fr / 24% 1fr; }
.layout-preview[data-layout-preview="mixed-sidebar"] { grid-template: 'head head' 9px 'sub main' 1fr / 24% 1fr; }
.layout-preview[data-layout-preview="mixed-two-column"] { grid-template: 'head head head' 9px 'side sub main' 1fr / 14% 20% 1fr; }
.layout-preview:is([data-layout-preview="two-column"], [data-layout-preview="mixed-sidebar"], [data-layout-preview="mixed-two-column"]) .layout-preview-sub { display: flex; }
.layout-preview[data-layout-preview="mixed-sidebar"] .layout-preview-side { display: none; }
@media (max-width: 360px) {
  .preference-control { column-gap: 8px; }
  .preference-colors { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>
