import { reactive, readonly } from 'vue'
import { readSaved, writeSaved } from './management'

export const workspaceTimezones = [
  { value: 'Asia/Shanghai', label: '中国标准时间（UTC+08:00）', labelEn: 'China Standard Time (UTC+08:00)' },
  { value: 'Asia/Tokyo', label: '日本标准时间（UTC+09:00）', labelEn: 'Japan Standard Time (UTC+09:00)' },
  { value: 'UTC', label: '协调世界时（UTC+00:00）', labelEn: 'Coordinated Universal Time (UTC+00:00)' },
] as const

export interface WorkspacePreferences {
  workspaceName: string
  email: string
  timezone: (typeof workspaceTimezones)[number]['value']
  orderAlerts: boolean
  stockAlerts: boolean
  weeklyReport: boolean
}

const defaults: WorkspacePreferences = {
  workspaceName: '演示商店',
  email: 'operations@example.com',
  timezone: 'Asia/Shanghai',
  orderAlerts: true,
  stockAlerts: true,
  weeklyReport: false,
}

const stored = readSaved<Partial<WorkspacePreferences> | null>('settings', null)
const storedWorkspaceName = typeof stored?.workspaceName === 'string' ? stored.workspaceName.trim() : ''
const savedPreferences = reactive<WorkspacePreferences>({
  workspaceName: storedWorkspaceName && storedWorkspaceName !== '北辰商店' ? storedWorkspaceName : defaults.workspaceName,
  email: typeof stored?.email === 'string'
    ? stored.email.trim() || defaults.email
    : defaults.email,
  timezone: workspaceTimezones.find(option => option.value === stored?.timezone)?.value ?? defaults.timezone,
  orderAlerts: typeof stored?.orderAlerts === 'boolean' ? stored.orderAlerts : defaults.orderAlerts,
  stockAlerts: typeof stored?.stockAlerts === 'boolean' ? stored.stockAlerts : defaults.stockAlerts,
  weeklyReport: typeof stored?.weeklyReport === 'boolean' ? stored.weeklyReport : defaults.weeklyReport,
})

export const workspacePreferences = readonly(savedPreferences)

export function saveWorkspacePreferences(preferences: WorkspacePreferences): boolean {
  Object.assign(savedPreferences, preferences)
  return writeSaved('settings', savedPreferences)
}
