import type { InjectionKey } from 'vue'

export const sidebarBranches: InjectionKey<Record<string, string>> = Symbol('sidebarBranches')
