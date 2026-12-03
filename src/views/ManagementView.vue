<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue'
import {
  Activity, BarChart3, Bell, Check, CircleDollarSign, Clock3,
  Package, Plus, Search, Settings2, ShoppingBag, SlidersHorizontal, Users,
} from 'lucide-vue-next'
import RecordDetailsDrawer from '@/components/management/RecordDetailsDrawer.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { saveWorkspacePreferences, workspacePreferences, workspaceTimezones } from '@/data/preferences'
import { loadManagementRecords, managementStatusEnglish, managementStatusLabel, writeSaved, type Collection, type ManagementRecord } from '@/data/management'
import { locale, t } from '@/data/locale'
import { allocateRevenue, getReport, reports } from '@/data/reports'

const props = withDefaults(defineProps<{ section: string; query?: string; statusPreset?: string }>(), { query: '' })

const collections = computed(() => ({
  orders: {
    title: t('订单管理', 'Orders'),
    description: t('查看订单记录，跟进处理与发货进度。', 'Review orders and track processing and shipping.'),
    entity: t('订单', 'Order'),
    empty: t('找不到匹配的订单', 'No matching orders'),
    tableTitle: t('订单列表', 'Order list'),
    total: t('订单总数', 'Total orders'),
    prefix: 'ORD',
    name: t('客户姓名', 'Customer name'),
    detail: t('商品名称', 'Product name'),
    value: t('订单金额', 'Order amount'),
    date: t('下单时间', 'Order date'),
    search: t('搜索订单号、客户或商品', 'Search by order number, customer, or product'),
    searchPlaceholder: t('搜索订单', 'Search orders'),
    statuses: ['处理中', '已发货', '已完成', '已取消'],
    highlights: ['处理中', '已完成'],
    icon: ShoppingBag,
  },
  products: {
    title: t('商品管理', 'Products'),
    description: t('维护商品信息、销售价格与上架状态。', 'Manage product information, prices, and listing status.'),
    entity: t('商品', 'Product'),
    empty: t('找不到匹配的商品', 'No matching products'),
    tableTitle: t('商品列表', 'Product list'),
    total: t('商品总数', 'Total products'),
    prefix: 'SKU',
    name: t('商品名称', 'Product name'),
    detail: t('分类', 'Category'),
    value: t('销售价格', 'Price'),
    date: t('添加时间', 'Date added'),
    search: t('搜索商品编号、名称或分类', 'Search by product ID, name, or category'),
    searchPlaceholder: t('搜索商品', 'Search products'),
    statuses: ['销售中', '库存不足', '待上架', '已下架'],
    highlights: ['销售中', '库存不足'],
    icon: Package,
  },
  customers: {
    title: t('客户管理', 'Customers'),
    description: t('浏览客户档案，记录联系方式与购买情况。', 'Browse customer profiles, contact details, and order activity.'),
    entity: t('客户', 'Customer'),
    empty: t('找不到匹配的客户', 'No matching customers'),
    tableTitle: t('客户列表', 'Customer list'),
    total: t('客户总数', 'Total customers'),
    prefix: 'CUS',
    name: t('客户姓名', 'Customer name'),
    detail: t('电子邮箱', 'Email address'),
    value: t('订单数量', 'Order count'),
    date: t('注册时间', 'Sign-up date'),
    search: t('搜索客户编号、姓名或邮箱', 'Search by customer ID, name, or email'),
    searchPlaceholder: t('搜索客户', 'Search customers'),
    statuses: ['活跃', '新客户', '未活跃'],
    highlights: ['活跃', '新客户'],
    icon: Users,
  },
} as const))

const activeCollection = computed<Collection>(() => {
  if (props.section === 'products' || props.section === 'customers') return props.section
  return 'orders'
})
const config = computed(() => collections.value[activeCollection.value])
const pendingStatus = '处理中'
const isPendingOrders = computed(() => props.section === 'orders' && props.statusPreset === pendingStatus)
const tableTitle = computed(() => isPendingOrders.value ? t('待处理订单列表', 'Pending order list') : config.value.tableTitle)
const records = reactive<Record<Collection, ManagementRecord[]>>({
  orders: loadManagementRecords('orders'),
  products: loadManagementRecords('products'),
  customers: loadManagementRecords('customers'),
})

const search = ref('')
const allStatuses = 'all'
const status = ref(allStatuses)
const timezoneId = useId()
const editorStatusId = useId()
const dialogOpen = ref(false)
const editing = ref<ManagementRecord | null>(null)
const detailsOpen = ref(false)
const selectedRecord = ref<ManagementRecord | null>(null)
const searchInput = ref<HTMLInputElement>()
const page = ref(1)
const pageSize = ref(5)
const form = reactive({ name: '', detail: '', value: 0, status: '' })
type Notice = { kind: 'storageUnavailable' | 'settingsSaved' } | { kind: 'pendingOrderUpdated' | 'recordSaved'; id: string }
const notice = ref<Notice | null>(null)
const noticeText = computed(() => {
  const message = notice.value
  switch (message?.kind) {
    case 'storageUnavailable': return t('当前会话已更新，浏览器存储不可用。', 'Changes apply to this session. Browser storage is unavailable.')
    case 'settingsSaved': return t('工作台偏好已保存在此浏览器。', 'Workspace preferences saved in this browser.')
    case 'pendingOrderUpdated': return t(`订单 ${message.id} 已更新并移出待处理列表。`, `Order ${message.id} was updated and removed from the pending list.`)
    case 'recordSaved': return t(`已保存${config.value.entity} ${message.id}`, `${config.value.entity} ${message.id} saved.`)
    default: return ''
  }
})
let detailTrigger: HTMLElement | null = null
let editorTrigger: HTMLElement | null = null
let editAfterDetails = false

watch([() => props.section, () => props.query, isPendingOrders], ([, query]) => {
  search.value = query
  status.value = allStatuses
  page.value = 1
  notice.value = null
  editAfterDetails = false
  detailsOpen.value = false
  dialogOpen.value = false
}, { immediate: true })

const collectionRecords = computed(() => {
  const collection = records[activeCollection.value]
  return isPendingOrders.value ? collection.filter(record => record.status === pendingStatus) : collection
})
const visibleRecords = computed(() => {
  const term = search.value.trim().toLocaleLowerCase()
  return collectionRecords.value.filter(record =>
    (status.value === allStatuses || record.status === status.value)
    && (!term || [record.id, record.name, record.detail, record.status, managementStatusEnglish(record.status)]
      .some(value => value.toLocaleLowerCase().includes(term))),
  )
})
const lastPage = computed(() => Math.max(1, Math.ceil(visibleRecords.value.length / pageSize.value)))
const paginatedRecords = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return visibleRecords.value.slice(start, start + pageSize.value)
})

watch([search, status], () => { page.value = 1 })
watch(lastPage, (maximum) => { page.value = Math.min(page.value, maximum) })

const statusTones: Record<string, string> = {
  已完成: 'green',
  销售中: 'green',
  活跃: 'green',
  处理中: 'amber',
  库存不足: 'orange',
  已发货: 'blue',
  新客户: 'blue',
  已取消: 'red',
  已下架: 'gray',
  未活跃: 'gray',
  待上架: 'gray',
}

const money = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol' }))
const recordDateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeZone: 'UTC' }))

const counters = computed(() => {
  const collection = collectionRecords.value
  if (isPendingOrders.value) {
    return [
      { label: t('待处理订单数', 'Pending orders'), value: collection.length, icon: Clock3, tone: 'amber' },
      { label: t('待处理金额', 'Pending amount'), value: money.value.format(collection.reduce((sum, record) => sum + record.value, 0)), icon: CircleDollarSign, tone: 'indigo' },
      { label: t('涉及客户', 'Customers affected'), value: new Set(collection.map(record => record.name)).size, icon: Users, tone: 'teal' },
    ]
  }

  return [
    { label: config.value.total, value: collection.length, icon: config.value.icon, tone: 'indigo' },
    ...config.value.highlights.map((label, index) => ({
      label: managementStatusLabel(label),
      value: collection.filter(record => record.status === label).length,
      icon: index === 0 ? Clock3 : Activity,
      tone: statusTones[label],
    })),
  ]
})

function formatRecordValue(record: ManagementRecord) {
  return activeCollection.value === 'customers' ? record.value.toLocaleString(locale.value) : money.value.format(record.value)
}

function formatRecordDate(value: string) {
  if (locale.value === 'zh-CN') return value
  const date = Date.parse(value)
  return Number.isFinite(date) ? recordDateFormat.value.format(date) : value
}

const details = computed(() => {
  const record = selectedRecord.value
  if (!record) return []
  return [
    { label: t('记录编号', 'Record ID'), value: record.id },
    { label: config.value.detail, value: record.detail },
    { label: config.value.value, value: formatRecordValue(record) },
    { label: config.value.date, value: formatRecordDate(record.date) },
  ]
})

function restoreFocus(trigger: HTMLElement | null) {
  const target = trigger?.isConnected ? trigger : searchInput.value
  target?.focus({ preventScroll: true })
}

function showDetails(event: MouseEvent, record: ManagementRecord) {
  detailTrigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  selectedRecord.value = record
  detailsOpen.value = true
}

function openEditor(trigger: EventTarget | null, record?: ManagementRecord) {
  editorTrigger = trigger instanceof HTMLElement ? trigger : null
  editing.value = record ?? null
  Object.assign(form, {
    name: record?.name ?? '',
    detail: record?.detail ?? '',
    value: record?.value ?? 0,
    status: record?.status ?? config.value.statuses[0],
  })
  dialogOpen.value = true
}

function editFromDetails() {
  editAfterDetails = true
  detailsOpen.value = false
}

function closeDetails(event: Event) {
  event.preventDefault()
  if (editAfterDetails && selectedRecord.value) {
    openEditor(detailTrigger, selectedRecord.value)
  } else {
    restoreFocus(detailTrigger)
  }
  editAfterDetails = false
}

function closeEditor(event: Event) {
  event.preventDefault()
  restoreFocus(editorTrigger)
}

function saveRecord() {
  const name = form.name.trim()
  const detail = form.detail.trim()
  if (!name || !detail || !Number.isFinite(form.value) || form.value < 0) return

  const key = activeCollection.value
  const current = editing.value
  const nextNumber = Math.max(0, ...records[key].map(record => Number(record.id.split('-')[1]) || 0)) + 1
  const record = {
    id: current?.id ?? `${config.value.prefix}-${nextNumber}`,
    date: current?.date ?? new Date().toLocaleDateString('sv-SE', { timeZone: workspacePreferences.timezone }),
    name,
    detail,
    value: form.value,
    status: form.status,
  }

  records[key] = current
    ? records[key].map(item => item.id === current.id ? record : item)
    : [record, ...records[key]]

  const persisted = writeSaved(key, records[key])
  if (!persisted) notice.value = { kind: 'storageUnavailable' }
  else if (isPendingOrders.value && record.status !== pendingStatus) notice.value = { kind: 'pendingOrderUpdated', id: record.id }
  else notice.value = { kind: 'recordSaved', id: record.id }
  dialogOpen.value = false

  if (!current) {
    search.value = ''
    status.value = allStatuses
    page.value = 1
  }
}

function clearFilters() {
  search.value = ''
  status.value = allStatuses
}

const periodValue = ref('30')
const period = computed(() => getReport(periodValue.value))
const salesPoints = computed(() => allocateRevenue(period.value.revenue, period.value.current).map((value, index) => ({
  label: period.value.dates[index],
  value,
})))
const chartValue = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }))
const periodLabel = computed(() => t(period.value.label, `Last ${period.value.value} days`))
const analyticsCounters = computed(() => [
  { label: t('销售额', 'Revenue'), value: money.value.format(period.value.revenue), icon: CircleDollarSign, tone: 'indigo' },
  { label: t('订单量', 'Orders'), value: period.value.orders.toLocaleString(locale.value), icon: ShoppingBag, tone: 'blue' },
  { label: t('活跃客户', 'Active customers'), value: period.value.customers.toLocaleString(locale.value), icon: Users, tone: 'teal' },
])

const preferences = reactive({ ...workspacePreferences })

const notificationOptions = computed(() => [
  { key: 'orderAlerts', label: t('订单状态提醒', 'Order status alerts'), description: t('订单进入待处理或发货阶段时提醒。', 'Get notified when an order is pending or ships.') },
  { key: 'stockAlerts', label: t('商品库存提醒', 'Stock alerts'), description: t('商品库存不足时提醒。', 'Get notified when a product is low in stock.') },
  { key: 'weeklyReport', label: t('每周简报', 'Weekly summary'), description: t('汇总一周的销售与客户数据。', 'See a weekly summary of sales and customer activity.') },
] as const)

function saveSettings() {
  preferences.workspaceName = preferences.workspaceName.trim()
  preferences.email = preferences.email.trim()
  if (!preferences.workspaceName || !preferences.email) return

  notice.value = { kind: saveWorkspacePreferences(preferences) ? 'settingsSaved' : 'storageUnavailable' }
}
</script>

<template>
  <section v-if="section === 'analytics'" class="management-page" aria-labelledby="analytics-title">
    <header class="page-heading">
      <div>
        <h1 id="analytics-title">{{ t('数据分析', 'Analytics') }}</h1>
        <p>{{ t('按周期查看销售趋势、订单量与活跃客户。', 'View sales trends, order volume, and active customers by period.') }}</p>
      </div>
      <div class="period-control" role="group" :aria-label="t('统计周期', 'Reporting period')">
        <Button
          v-for="option in reports"
          :key="option.value"
          :variant="periodValue === option.value ? 'default' : 'ghost'"
          :aria-pressed="periodValue === option.value"
          size="sm"
          @click="periodValue = option.value"
        >
          {{ t(option.label, `Last ${option.value} days`) }}
        </Button>
      </div>
    </header>
    <div class="counter-grid">
      <article v-for="item in analyticsCounters" :key="item.label" class="counter-card">
        <span class="counter-icon" :class="item.tone"><component :is="item.icon" :size="19" /></span>
        <div><p>{{ item.label }}</p><strong>{{ item.value }}</strong></div>
      </article>
    </div>

    <section class="management-panel analytics-panel" aria-labelledby="sales-title">
      <header class="panel-heading">
        <span class="counter-icon indigo"><BarChart3 :size="19" /></span>
        <div><h2 id="sales-title">{{ t('销售额趋势', 'Revenue trend') }}</h2><p>{{ periodLabel }} · {{ t('千元人民币', 'CNY thousands') }}</p></div>
      </header>
      <ul class="bar-chart" :aria-label="t(`${periodLabel}销售额`, `Revenue for the ${periodLabel.toLowerCase()}`)">
        <li v-for="(point, index) in salesPoints" :key="index" class="bar-entry" :title="`${point.label} ${money.format(point.value)}`">
          <div class="bar-column">
            <div class="chart-bar" :style="{ height: `${point.value / (period.scale * 10)}%` }">
              <span class="bar-amount">{{ chartValue.format(point.value / 1000) }}</span>
            </div>
          </div>
          <span class="bar-label">{{ point.label }}</span>
        </li>
      </ul>
    </section>
  </section>

  <section v-else-if="section === 'settings'" class="management-page" aria-labelledby="settings-title">
    <header class="page-heading">
      <div><h1 id="settings-title">{{ t('系统设置', 'Settings') }}</h1><p>{{ t('管理工作台信息与通知偏好。', 'Manage workspace information and notification preferences.') }}</p></div>
    </header>
    <form class="settings-form" @submit.prevent="saveSettings">
      <section class="management-panel settings-panel" aria-labelledby="workspace-title">
        <header class="panel-heading">
          <span class="counter-icon indigo"><Settings2 :size="19" /></span>
          <div><h2 id="workspace-title">{{ t('工作台信息', 'Workspace information') }}</h2><p>{{ t('设置名称、联系邮箱和默认时区。', 'Set your workspace name, contact email, and default time zone.') }}</p></div>
        </header>
        <div class="settings-fields">
          <label class="field">
            <span>{{ t('工作台名称', 'Workspace name') }}</span>
            <input v-model.trim="preferences.workspaceName" class="control" autocomplete="organization" maxlength="80" required>
          </label>
          <label class="field">
            <span>{{ t('联系邮箱', 'Contact email') }}</span>
            <input v-model.trim="preferences.email" class="control" type="email" autocomplete="email" maxlength="120" required>
          </label>
          <div class="field">
            <label :for="timezoneId">{{ t('默认时区', 'Default time zone') }}</label>
            <Select v-model="preferences.timezone" :key="locale">
              <SelectTrigger :id="timezoneId"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="option in workspaceTimezones" :key="option.value" :value="option.value">
                  {{ t(option.label, option.labelEn) }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section class="management-panel settings-panel" aria-labelledby="notification-title">
        <header class="panel-heading">
          <span class="counter-icon indigo"><Bell :size="19" /></span>
          <div><h2 id="notification-title">{{ t('通知偏好', 'Notification preferences') }}</h2><p>{{ t('为演示工作台选择需要关注的通知类型。', 'Choose which notifications to receive in the demo workspace.') }}</p></div>
        </header>
        <div class="notification-settings">
          <label v-for="item in notificationOptions" :key="item.key" class="notification-field">
            <span><strong>{{ item.label }}</strong><small>{{ item.description }}</small></span>
            <input v-model="preferences[item.key]" type="checkbox" role="switch" class="switch">
          </label>
        </div>
      </section>
      <div class="settings-actions">
        <Button type="submit">{{ t('保存设置', 'Save settings') }}</Button>
        <p aria-live="polite">{{ noticeText }}</p>
      </div>
    </form>
  </section>

  <section v-else class="management-page" aria-labelledby="management-title">
    <header class="page-heading">
      <div>
        <h1 id="management-title">{{ isPendingOrders ? t('待处理订单', 'Pending Orders') : config.title }}</h1>
        <p>{{ isPendingOrders ? t('查看仍在处理中的订单，并更新订单进度。', 'Review orders still being processed and update their status.') : config.description }}</p>
      </div>
      <Button v-if="!isPendingOrders" type="button" @click="openEditor($event.currentTarget)">
        <Plus :size="17" />{{ t(`新增${config.entity}`, `Add ${config.entity.toLowerCase()}`) }}
      </Button>
    </header>

    <div class="counter-grid">
      <article v-for="item in counters" :key="item.label" class="counter-card">
        <span class="counter-icon" :class="item.tone"><component :is="item.icon" :size="19" /></span>
        <div><p>{{ item.label }}</p><strong>{{ item.value }}</strong></div>
      </article>
    </div>

    <section class="management-panel table-panel" :aria-label="tableTitle">
      <div class="table-tools">
        <h2>{{ tableTitle }}</h2>
        <div class="filter-controls">
          <label class="search-wrap">
            <Search :size="17" aria-hidden="true" />
            <input
              ref="searchInput"
              v-model="search"
              type="search"
              class="control"
              :placeholder="config.searchPlaceholder"
              :aria-label="config.search"
            >
          </label>
          <Select v-if="!isPendingOrders" v-model="status" :key="locale">
            <SelectTrigger class="filter-select" :aria-label="t('筛选状态', 'Filter by status')">
              <template #leading><SlidersHorizontal :size="16" /></template>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem :value="allStatuses">
                <template #leading><SlidersHorizontal :size="15" /></template>
                {{ t('全部状态', 'All statuses') }}
              </SelectItem>
              <SelectItem v-for="option in config.statuses" :key="option" :value="option">
                <template #leading><span class="select-status-dot" :class="statusTones[option]" /></template>
                {{ managementStatusLabel(option) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div v-if="visibleRecords.length" class="table-frame">
        <table role="table" class="records-table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">{{ config.name }}</th>
              <th scope="col" role="columnheader">{{ config.detail }}</th>
              <th scope="col" role="columnheader">{{ config.value }}</th>
              <th scope="col" role="columnheader">{{ config.date }}</th>
              <th scope="col" role="columnheader">{{ t('状态', 'Status') }}</th>
              <th scope="col" role="columnheader" class="actions-heading">{{ t('操作', 'Actions') }}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <tr v-for="record in paginatedRecords" :key="record.id" role="row">
              <td role="cell" class="record-name">
                <strong>{{ record.name }}</strong>
                <span>{{ record.id }}</span>
              </td>
              <td role="cell" class="record-detail" :data-label="config.detail">{{ record.detail }}</td>
              <td role="cell" class="record-amount" :data-label="config.value">
                {{ formatRecordValue(record) }}
              </td>
              <td role="cell" class="record-date" :data-label="config.date"><time :datetime="record.date">{{ formatRecordDate(record.date) }}</time></td>
              <td role="cell" class="record-status">
                <span class="status-pill" :class="statusTones[record.status] || 'gray'">{{ managementStatusLabel(record.status) }}</span>
              </td>
              <td role="cell" class="record-actions">
                <div class="record-action-group">
                  <Button
                    variant="ghost"
                    size="sm"
                    :aria-label="t(`查看 ${record.name} ${record.id} 详情`, `View details for ${record.name} ${record.id}`)"
                    @click="showDetails($event, record)"
                  >{{ t('详情', 'Details') }}</Button>
                  <Button
                    class="record-edit"
                    variant="ghost"
                    size="sm"
                    :aria-label="t(`编辑 ${record.name} ${record.id}`, `Edit ${record.name} ${record.id}`)"
                    @click="openEditor($event.currentTarget, record)"
                  >{{ t('编辑', 'Edit') }}</Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-state">
        <span class="counter-icon indigo"><Search :size="19" /></span>
        <h3>{{ isPendingOrders && !search ? t('暂无待处理订单', 'No pending orders') : config.empty }}</h3>
        <p v-if="!isPendingOrders">{{ t('调整关键词或状态筛选后重试。', 'Try a different search term or status filter.') }}</p>
        <p v-else-if="search">{{ t('调整关键词后重试。', 'Try a different search term.') }}</p>
        <Button v-if="search || status !== allStatuses" variant="outline" size="sm" @click="clearFilters">{{ t('清除筛选', 'Clear filters') }}</Button>
      </div>

      <footer class="table-footer">
        <AppPagination v-model:page="page" v-model:page-size="pageSize" :total="visibleRecords.length" :label="t(`${tableTitle}分页`, `${tableTitle} pagination`)" />
        <p class="table-notice" role="status"><Check v-if="notice" :size="15" />{{ noticeText }}</p>
      </footer>
    </section>

    <RecordDetailsDrawer
      v-if="selectedRecord"
      v-model:open="detailsOpen"
      :entity="config.entity"
      :name="selectedRecord.name"
      :status="managementStatusLabel(selectedRecord.status)"
      :status-tone="statusTones[selectedRecord.status]"
      :icon="config.icon"
      :items="details"
      @edit="editFromDetails"
      @close-auto-focus="closeDetails"
    />

    <Dialog v-model:open="dialogOpen">
      <DialogContent @close-auto-focus="closeEditor">
        <DialogTitle class="dialog-title">
          {{ editing ? t(`编辑${config.entity}`, `Edit ${config.entity.toLowerCase()}`) : t(`新增${config.entity}`, `Add ${config.entity.toLowerCase()}`) }}
        </DialogTitle>
        <DialogDescription class="dialog-description">
          {{ editing ? t(`记录编号 ${editing.id}`, `Record ID ${editing.id}`) : t(`填写${config.entity}信息，完成后保存。`, `Enter the ${config.entity.toLowerCase()} details and save them.`) }}
        </DialogDescription>
        <form class="dialog-form" @submit.prevent="saveRecord">
          <label class="field">
            <span>{{ config.name }}</span>
            <input v-model.trim="form.name" class="control" maxlength="80" required>
          </label>
          <label class="field">
            <span>{{ config.detail }}</span>
            <input
              v-model.trim="form.detail"
              class="control"
              :type="activeCollection === 'customers' ? 'email' : 'text'"
              maxlength="120"
              required
            >
          </label>
          <label class="field">
            <span>{{ config.value }}{{ activeCollection === 'customers' ? '' : t('（元）', ' (CNY)') }}</span>
            <input
              v-model.number="form.value"
              class="control"
              type="number"
              min="0"
              :step="activeCollection === 'customers' ? 1 : 0.01"
              required
            >
          </label>
          <div class="field">
            <label :for="editorStatusId">{{ t('状态', 'Status') }}</label>
            <Select v-model="form.status" :key="locale">
              <SelectTrigger :id="editorStatusId"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="option in config.statuses" :key="option" :value="option">
                  <template #leading><span class="select-status-dot" :class="statusTones[option]" /></template>
                  {{ managementStatusLabel(option) }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="dialog-actions">
            <Button type="button" variant="outline" @click="dialogOpen = false">{{ t('取消', 'Cancel') }}</Button>
            <Button type="submit">{{ t(`保存${config.entity}`, `Save ${config.entity.toLowerCase()}`) }}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </section>
</template>

<style scoped>
.management-page {
  display: grid;
  gap: 24px;
  min-width: 0;
}

.page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.page-heading h1 {
  margin: 0;
  color: var(--foreground);
  font-size: clamp(1.55rem, 3vw, 2rem);
  font-weight: 740;
  letter-spacing: -0.045em;
}

.page-heading p,
.panel-heading p {
  margin: 6px 0 0;
  color: var(--muted-foreground);
  font-size: 0.875rem;
}

.page-heading :deep(button),
.settings-actions :deep(button),
.dialog-actions :deep(button) {
  min-height: 40px;
  flex: none;
}

.counter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.counter-card,
.management-panel {
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--card);
  box-shadow: 0 2px 5px rgb(23 33 52 / 3%);
}

.counter-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 19px 20px;
}

.counter-icon {
  display: inline-grid;
  width: 42px;
  height: 42px;
  flex: none;
  place-items: center;
  border-radius: 11px;
}

.counter-icon.indigo {
  color: var(--accent-foreground);
  background: var(--accent);
}

.counter-icon.amber,
.status-pill.amber {
  color: var(--ios-yellow-ink);
  background: var(--ios-yellow-soft);
}

.counter-icon.orange,
.status-pill.orange {
  color: var(--ios-orange-ink);
  background: var(--ios-orange-soft);
}

.counter-icon.green,
.status-pill.green {
  color: var(--ios-green-ink);
  background: var(--ios-green-soft);
}

.counter-icon.blue,
.status-pill.blue {
  color: var(--ios-blue-ink);
  background: var(--ios-blue-soft);
}

.counter-icon.teal {
  color: var(--ios-teal-ink);
  background: var(--ios-teal-soft);
}

.counter-card p {
  margin: 0 0 3px;
  color: var(--muted-foreground);
  font-size: 0.875rem;
}

.counter-card strong {
  display: block;
  color: var(--foreground);
  font-size: clamp(1.05rem, 2vw, 1.5rem);
  font-weight: 720;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.035em;
}

.table-tools,
.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
}

.table-tools h2,
.panel-heading h2 {
  margin: 0;
  color: var(--foreground);
  font-size: 1rem;
  font-weight: 680;
}

.filter-controls {
  display: flex;
  gap: 10px;
}

.control {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 8px 11px;
  border: 1px solid var(--border);
  border-radius: 8px;
  outline: none;
  color: var(--foreground);
  background: var(--card);
  font: inherit;
  font-size: 0.875rem;
}

.control:focus-visible,
.switch:focus-visible {
  border-color: var(--primary);
  outline: 2px solid color-mix(in srgb, var(--primary) 28%, transparent);
  outline-offset: 1px;
}

.control::placeholder {
  color: var(--muted-foreground);
}

.search-wrap {
  position: relative;
  display: block;
  min-width: 0;
  width: 238px;
}

.search-wrap :deep(svg) {
  position: absolute;
  top: 50%;
  left: 12px;
  z-index: 1;
  color: var(--muted-foreground);
  pointer-events: none;
  transform: translateY(-50%);
}

.search-wrap input {
  padding-left: 36px;
}

.filter-select {
  width: 144px;
  flex: none;
}

.filter-select:lang(en) { width: 170px; }

.select-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--muted-foreground);
}

.select-status-dot.green { background: var(--ios-green); }
.select-status-dot.amber { background: var(--ios-yellow); }
.select-status-dot.orange { background: var(--ios-orange); }
.select-status-dot.blue { background: var(--ios-blue); }
.select-status-dot.red { background: var(--ios-red); }

.table-frame {
  overflow-x: auto;
}

.records-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--foreground);
  font-size: 0.875rem;
  text-align: left;
}

.records-table th,
.records-table td {
  padding: 13px 12px;
  text-align: left;
}

.records-table th {
  border-block: 1px solid var(--border);
  color: var(--muted-foreground);
  background: var(--muted);
  font-weight: 570;
  white-space: nowrap;
}

.records-table th:first-child,
.records-table td:first-child {
  padding-left: 20px;
}

.records-table td {
  border-bottom: 1px solid var(--border);
}

.records-table tr:last-child td {
  border-bottom: 0;
}

.records-table tbody tr:hover {
  background: color-mix(in srgb, var(--accent) 40%, var(--card));
}

.records-table .record-name strong,
.records-table .record-name > span {
  display: block;
  overflow-wrap: anywhere;
}

.record-name strong {
  font-weight: 650;
}

.record-name > span {
  margin-top: 4px;
  color: var(--muted-foreground);
  font-size: 0.75rem;
}

.record-detail {
  overflow-wrap: anywhere;
}

.record-amount {
  font-weight: 635;
  font-variant-numeric: tabular-nums;
}

.record-date {
  color: var(--muted-foreground);
  white-space: nowrap;
}

.status-pill {
  display: inline-flex;
  min-height: 24px;
  align-items: center;
  justify-content: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 610;
  white-space: nowrap;
}

.status-pill.red {
  color: var(--ios-red-ink);
  background: var(--ios-red-soft);
}

.status-pill.gray {
  color: var(--muted-foreground);
  background: var(--muted);
}

.records-table .actions-heading,
.records-table .record-actions {
  padding-right: 20px;
  text-align: right;
}

.record-action-group {
  display: flex;
  justify-content: flex-end;
  gap: 2px;
}

.record-actions :deep(button) {
  min-height: 34px;
  padding-inline: 8px;
  white-space: nowrap;
}

.record-actions .record-edit { color: var(--primary); }

.table-footer {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  border-top: 1px solid var(--border);
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}

.table-notice,
.settings-actions p {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--ios-green-ink);
  font-size: 0.8125rem;
}

.table-notice:empty { position: absolute; }

.empty-state {
  display: grid;
  min-height: 230px;
  place-content: center;
  justify-items: center;
  gap: 10px;
  padding: 24px;
  border-top: 1px solid var(--border);
  text-align: center;
}

.empty-state h3,
.empty-state p {
  margin: 0;
  font-size: 0.875rem;
}

.empty-state p {
  color: var(--muted-foreground);
}

.period-control {
  display: inline-flex;
  max-width: 100%;
  flex: none;
  flex-wrap: wrap;
  gap: 3px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--card);
}

.period-control :deep(button) {
  min-height: 34px;
  white-space: nowrap;
}

.analytics-panel,
.settings-panel {
  padding: 22px;
}

.panel-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bar-chart {
  display: flex;
  min-height: 248px;
  gap: 12px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
}

.bar-entry {
  display: grid;
  min-width: 0;
  flex: 1;
  grid-template-rows: 1fr auto;
  justify-items: center;
  gap: 9px;
  text-align: center;
}

.bar-column {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: end;
  justify-content: center;
  border-bottom: 1px solid var(--border);
  background: repeating-linear-gradient(to top, transparent 0 calc(25% - 1px), var(--border) calc(25% - 1px) 25%);
}

.chart-bar {
  position: relative;
  width: min(60%, 48px);
  border-radius: 7px 7px 0 0;
  background: linear-gradient(180deg, color-mix(in srgb, var(--primary) 75%, var(--card)), var(--primary));
}

@media (prefers-reduced-motion: no-preference) {
  .chart-bar { transition: height 260ms var(--motion-enter-ease, ease-out); }
}

.bar-amount {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 5px);
  color: var(--foreground);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  transform: translateX(-50%);
}

.bar-label {
  color: var(--muted-foreground);
  font-size: 0.8125rem;
  white-space: nowrap;
}

.settings-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 16px;
}

.settings-fields,
.notification-settings,
.dialog-form {
  display: grid;
  gap: 16px;
  margin-top: 22px;
}

.field {
  display: grid;
  gap: 7px;
  color: var(--foreground);
  font-size: 0.875rem;
  font-weight: 570;
}

.field .control {
  font-weight: 430;
}

.notification-settings {
  gap: 0;
}

.notification-field {
  display: flex;
  min-height: 62px;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  border-bottom: 1px solid var(--border);
  cursor: pointer;
}

.notification-field:last-child {
  border-bottom: 0;
}

.notification-field strong,
.notification-field small {
  display: block;
  margin-block: 4px;
  font-size: 0.875rem;
}

.notification-field small {
  color: var(--muted-foreground);
  font-size: 0.8125rem;
}

.switch {
  position: relative;
  width: 42px;
  height: 24px;
  flex: none;
  margin: 0;
  border: 1px solid #b8c0d2;
  border-radius: 20px;
  appearance: none;
  background: #d7deeb;
  cursor: pointer;
}

.switch::after {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgb(24 33 53 / 22%);
  content: '';
  transition: transform 140ms ease;
}

.switch:checked {
  border-color: var(--primary-action);
  background: var(--primary-action);
}

.switch:checked::after {
  transform: translateX(18px);
}

.settings-actions,
.dialog-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-actions {
  grid-column: 1 / -1;
}

.dialog-form {
  margin-top: 16px;
}

.dialog-actions {
  justify-content: end;
  margin-top: 4px;
}

@media (max-width: 850px) {
  .table-tools {
    flex-wrap: wrap;
  }

  .settings-form {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .management-page {
    gap: 16px;
  }

  .page-heading {
    flex-wrap: wrap;
    align-items: end;
    gap: 12px;
  }

  .page-heading :deep(button),
  .settings-actions :deep(button),
  .dialog-actions :deep(button) {
    min-height: 44px;
  }

  .page-heading .period-control :deep(button) {
    min-height: 36px;
  }

  .counter-grid {
    gap: 8px;
  }

  .counter-card {
    align-items: start;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
  }

  .counter-card .counter-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
  }

  .counter-card p {
    font-size: 0.75rem;
  }

  .counter-card strong {
    font-size: clamp(0.85rem, 3.5vw, 1.25rem);
    overflow-wrap: anywhere;
  }

  .table-tools,
  .table-footer {
    align-items: start;
    flex-direction: column;
    gap: 10px;
    padding: 13px;
  }

  .filter-controls {
    width: 100%;
    gap: 8px;
  }

  .search-wrap {
    width: auto;
    flex: 1;
  }

  .filter-select {
    width: 112px;
  }

  .filter-select:lang(en) { width: 152px; }

  .filter-select :deep([data-slot="select-leading"]) { display: none; }

  .control {
    min-height: 44px;
    font-size: 1rem;
  }

  .records-table,
  .records-table tbody {
    display: block;
  }

  .records-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .records-table tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 9px 12px;
    padding: 12px 14px;
    border-top: 1px solid var(--border);
  }

  .records-table td,
  .records-table td:first-child,
  .records-table .record-actions {
    min-width: 0;
    padding: 0;
    border: 0;
  }

  .record-name {
    grid-row: 1;
    grid-column: 1;
  }

  .record-status {
    grid-row: 1;
    grid-column: 2;
    justify-self: end;
  }

  .record-detail {
    grid-row: 2;
    grid-column: 1 / -1;
  }

  .record-amount {
    grid-row: 3;
    grid-column: 1;
  }

  .record-date {
    grid-row: 4;
    grid-column: 1;
    white-space: normal;
  }

  .record-date time { white-space: nowrap; }

  .record-actions {
    grid-row: 3 / 5;
    grid-column: 2;
  }

  .record-actions :deep(button) {
    min-height: 44px;
  }

  .records-table td[data-label]::before {
    display: inline-block;
    margin-right: 8px;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    font-weight: 450;
    content: attr(data-label);
  }

  .analytics-panel,
  .settings-panel {
    padding: 15px;
  }

  .bar-chart {
    gap: 6px;
  }

  .bar-amount {
    font-size: 0.75rem;
  }
}

@media (max-width: 360px) {
  .filter-controls:lang(en) { flex-direction: column; }
  .filter-select:lang(en) { width: 100%; }
}

@media (pointer: coarse) {
  .control {
    min-height: 44px;
    font-size: 1rem;
  }

  .management-page :deep(button),
  .dialog-actions :deep(button) {
    min-height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .switch::after {
    transition: none;
  }
}
</style>
