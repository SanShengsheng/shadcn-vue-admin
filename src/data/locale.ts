import { readonly, ref } from 'vue'

export const languageOptions = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' },
] as const

type Locale = (typeof languageOptions)[number]['value']
const storageKey = 'northstar.locale'

function loadLocale(): Locale {
  try {
    return localStorage.getItem(storageKey) === 'en-US' ? 'en-US' : 'zh-CN'
  } catch {
    return 'zh-CN'
  }
}

const selected = ref(loadLocale())
export const locale = readonly(selected)

export function setLocale(value: unknown) {
  if (value !== 'zh-CN' && value !== 'en-US') return
  selected.value = value
  try {
    localStorage.setItem(storageKey, value)
  } catch {
    // The selection remains active in this tab when storage is unavailable.
  }
}

export function t(zh: string, en: string) {
  return locale.value === 'en-US' ? en : zh
}
