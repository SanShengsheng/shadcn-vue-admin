<script setup lang="ts">
import { computed } from 'vue'
import { appearancePreferences as prefs } from '@/data/appearance'
import { appName } from '@/data/branding'

function webUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    return undefined
  }
}

const companyUrl = computed(() => webUrl(prefs.copyrightUrl))
const registrationUrl = computed(() => webUrl(prefs.copyrightIcpUrl))
</script>

<template>
  <footer v-if="prefs.footerVisible" class="workspace-footer" :data-fixed="prefs.footerFixed">
    <div v-if="prefs.copyrightVisible" class="workspace-copyright">
      <span v-if="prefs.copyrightYear">© {{ prefs.copyrightYear }}</span>
      <component :is="companyUrl ? 'a' : 'span'" :href="companyUrl" :target="companyUrl ? '_blank' : undefined" :rel="companyUrl ? 'noopener noreferrer' : undefined">
        {{ prefs.copyrightCompany || appName }}
      </component>
      <component v-if="prefs.copyrightIcp" :is="registrationUrl ? 'a' : 'span'" :href="registrationUrl" :target="registrationUrl ? '_blank' : undefined" :rel="registrationUrl ? 'noopener noreferrer' : undefined">
        {{ prefs.copyrightIcp }}
      </component>
    </div>
  </footer>
</template>

<style scoped>
.workspace-footer { z-index: 8; margin-block-start: auto; min-height: 42px; padding: 10px 20px; border-top: 1px solid var(--border); background: var(--card); color: var(--muted-foreground); font-size: .8125rem; }
.workspace-footer[data-fixed="true"] { position: sticky; bottom: 0; }
.workspace-copyright { display: flex; flex-wrap: wrap; justify-content: center; column-gap: 6px; row-gap: 2px; overflow-wrap: anywhere; }
.workspace-copyright a:hover { color: var(--primary); text-decoration: underline; }
.workspace-copyright > :nth-child(3) { margin-inline-start: 9px; }
</style>
