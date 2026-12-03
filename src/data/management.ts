import { t } from './locale'

export type Collection = 'orders' | 'products' | 'customers'

export interface ManagementRecord {
  id: string
  name: string
  detail: string
  value: number
  date: string
  status: string
}

export const managementStoragePrefix = 'northstar.management.'

const englishStatuses = new Map([
  ['处理中', 'Processing'],
  ['已发货', 'Shipped'],
  ['已完成', 'Completed'],
  ['已取消', 'Canceled'],
  ['销售中', 'On sale'],
  ['库存不足', 'Low stock'],
  ['待上架', 'Pending listing'],
  ['已下架', 'Unlisted'],
  ['活跃', 'Active'],
  ['新客户', 'New customer'],
  ['未活跃', 'Inactive'],
])

export function managementStatusEnglish(status: string) {
  return englishStatuses.get(status) ?? status
}

export function managementStatusLabel(status: string) {
  return t(status, managementStatusEnglish(status))
}

const records: Record<Collection, ManagementRecord[]> = {
  orders: [
    { id: 'ORD-2048', name: '林佳怡', detail: '无线降噪耳机', value: 1299, date: '2026-12-02', status: '已完成' },
    { id: 'ORD-2047', name: '陈一诺', detail: '机械键盘 Pro', value: 699, date: '2026-12-02', status: '处理中' },
    { id: 'ORD-2046', name: '王子越', detail: '都市通勤双肩包', value: 459, date: '2026-12-01', status: '已完成' },
    { id: 'ORD-2045', name: '赵明萱', detail: '便携蓝牙音箱', value: 389, date: '2026-12-01', status: '已发货' },
    { id: 'ORD-2044', name: '周文昊', detail: '智能桌面灯', value: 249, date: '2026-11-30', status: '已取消' },
    { id: 'ORD-2043', name: '高思涵', detail: '便携充电套装', value: 329, date: '2026-11-29', status: '已完成' },
    { id: 'ORD-2042', name: '沈书言', detail: '轻量无线鼠标', value: 189, date: '2026-11-28', status: '处理中' },
    { id: 'ORD-2041', name: '承晨', detail: '旅行收纳三件套', value: 129, date: '2026-11-27', status: '已完成' },
  ],
  products: [
    { id: 'SKU-108', name: '无线降噪耳机', detail: '影音配件', value: 1299, date: '2025-06-02', status: '销售中' },
    { id: 'SKU-107', name: '机械键盘 Pro', detail: '办公外设', value: 699, date: '2025-06-04', status: '销售中' },
    { id: 'SKU-106', name: '都市通勤双肩包', detail: '通勤生活', value: 459, date: '2025-06-08', status: '销售中' },
    { id: 'SKU-105', name: '便携蓝牙音箱', detail: '影音配件', value: 389, date: '2025-06-09', status: '库存不足' },
    { id: 'SKU-104', name: '智能桌面灯', detail: '办公外设', value: 249, date: '2025-06-12', status: '销售中' },
    { id: 'SKU-103', name: '便携充电套装', detail: '数码配件', value: 329, date: '2025-06-15', status: '待上架' },
    { id: 'SKU-102', name: '轻量无线鼠标', detail: '办公外设', value: 189, date: '2025-06-16', status: '库存不足' },
    { id: 'SKU-101', name: '旅行收纳三件套', detail: '通勤生活', value: 129, date: '2025-06-18', status: '已下架' },
  ],
  customers: [
    { id: 'CUS-108', name: '林佳怡', detail: 'jiayi@example.com', value: 12, date: '2025-05-12', status: '活跃' },
    { id: 'CUS-107', name: '陈一诺', detail: 'yinuo@example.com', value: 6, date: '2025-05-25', status: '活跃' },
    { id: 'CUS-106', name: '王子越', detail: 'ziyue@example.com', value: 15, date: '2025-04-09', status: '活跃' },
    { id: 'CUS-105', name: '赵明萱', detail: 'mingxuan@example.com', value: 2, date: '2025-06-14', status: '新客户' },
    { id: 'CUS-104', name: '周文昊', detail: 'wenhao@example.com', value: 3, date: '2025-03-04', status: '未活跃' },
    { id: 'CUS-103', name: '高思涵', detail: 'sihan@example.com', value: 1, date: '2025-06-20', status: '新客户' },
    { id: 'CUS-102', name: '沈书言', detail: 'shuyan@example.com', value: 4, date: '2025-05-08', status: '活跃' },
    { id: 'CUS-101', name: '承晨', detail: 'chenchen@example.com', value: 0, date: '2025-01-28', status: '未活跃' },
  ],
}

export function readSaved<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(managementStoragePrefix + key)
    return saved ? JSON.parse(saved) as T : fallback
  } catch {
    return fallback
  }
}

export function writeSaved<T>(key: string, data: T): boolean {
  try {
    localStorage.setItem(managementStoragePrefix + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function loadManagementRecords(collection: Collection): ManagementRecord[] {
  return readSaved(collection, records[collection])
}
