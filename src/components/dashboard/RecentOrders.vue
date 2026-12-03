<script setup lang="ts">
import { Clipboard, Ellipsis, PackageOpen, ReceiptText } from 'lucide-vue-next'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui'
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { locale, t } from '@/data/locale'
import { loadManagementRecords, managementStatusLabel, type ManagementRecord } from '@/data/management'

const emit = defineEmits<{ 'view-all': [] }>()

const orders = loadManagementRecords('orders')
  .slice()
  .sort((first, second) => second.date.localeCompare(first.date))
  .slice(0, 5)
const headingId = useId()
const detailsOpen = ref(false)
const activeOrder = ref<ManagementRecord>()
const copyState = ref<'copied' | 'error' | null>(null)
const copyMessage = computed(() => {
  if (copyState.value === 'copied') return t('已复制订单号', 'Order number copied')
  if (copyState.value === 'error') return t('暂时无法复制，可在订单详情中选择订单号', 'Copy failed. You can select the order number in its details.')
  return ''
})
let copyTimer: number | undefined
const currency = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol' }))
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }))

function formatDate(date: string) {
  const time = Date.parse(date)
  return locale.value === 'en-US' && Number.isFinite(time) ? dateFormat.value.format(time) : date
}

function triggerId(order: ManagementRecord) {
  return `${headingId}-${order.id}`
}

function showDetails(order: ManagementRecord) {
  activeOrder.value = order
  detailsOpen.value = true
}

function preserveDialogFocus(event: Event) {
  if (detailsOpen.value) event.preventDefault()
}

function restoreRowFocus(event: Event) {
  event.preventDefault()
  if (activeOrder.value) document.getElementById(triggerId(activeOrder.value))?.focus()
}

async function copyOrderNumber(order: ManagementRecord) {
  window.clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(order.id)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'error'
  }
  copyTimer = window.setTimeout(() => { copyState.value = null }, 2600)
}

onBeforeUnmount(() => window.clearTimeout(copyTimer))
</script>

<template>
  <section class="recent-orders" :aria-labelledby="headingId">
    <header class="orders-header">
      <div>
        <h2 :id="headingId">{{ t('最近订单', 'Recent orders') }}</h2>
        <p>{{ t('追踪最新的订单与支付状态', 'Track recent orders and payment status') }}</p>
      </div>
      <Button variant="outline" size="sm" class="view-all" @click="emit('view-all')">
        {{ t('查看全部', 'View all') }}
      </Button>
    </header>

    <table v-if="orders.length" class="orders-table" role="table" :aria-labelledby="headingId">
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">{{ t('订单编号', 'Order number') }}</th>
          <th scope="col" role="columnheader">{{ t('客户', 'Customer') }}</th>
          <th scope="col" role="columnheader">{{ t('商品', 'Product') }}</th>
          <th scope="col" role="columnheader">{{ t('日期', 'Date') }}</th>
          <th scope="col" role="columnheader">{{ t('金额', 'Amount') }}</th>
          <th scope="col" role="columnheader">{{ t('状态', 'Status') }}</th>
          <th scope="col" role="columnheader"><span class="sr-only">{{ t('操作', 'Actions') }}</span></th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr v-for="(order, index) in orders" :key="order.id" role="row">
          <td class="order-number" role="cell">#{{ order.id }}</td>
          <td class="customer-cell" role="cell">
            <span class="customer-avatar" :data-color="index % 5" aria-hidden="true">{{ Array.from(order.name)[0] }}</span>
            <span>{{ order.name }}</span>
          </td>
          <td class="product-cell" role="cell">{{ order.detail }}</td>
          <td class="date-cell" role="cell"><time :datetime="order.date">{{ formatDate(order.date) }}</time></td>
          <td class="amount-cell" role="cell">{{ currency.format(order.value) }}</td>
          <td class="status-cell" role="cell">
            <span class="order-status" :data-status="order.status">{{ managementStatusLabel(order.status) }}</span>
          </td>
          <td class="actions-cell" role="cell">
            <DropdownMenuRoot>
              <DropdownMenuTrigger as-child>
                <Button
                  :id="triggerId(order)"
                  variant="ghost"
                  size="icon"
                  class="order-action"
                  :aria-label="t(`订单 ${order.id} 的操作`, `Actions for order ${order.id}`)"
                >
                  <Ellipsis :size="18" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuPortal>
                <DropdownMenuContent
                  class="menu-content order-menu"
                  side="bottom"
                  align="end"
                  :side-offset="6"
                  :collision-padding="12"
                  @close-auto-focus="preserveDialogFocus"
                >
                  <DropdownMenuItem class="menu-item" @select="showDetails(order)">
                    <ReceiptText :size="16" aria-hidden="true" />
                    {{ t('查看详情', 'View details') }}
                  </DropdownMenuItem>
                  <DropdownMenuItem class="menu-item" @select="copyOrderNumber(order)">
                    <Clipboard :size="16" aria-hidden="true" />
                    {{ t('复制订单号', 'Copy order number') }}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenuRoot>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-else class="orders-empty">
      <PackageOpen :size="27" aria-hidden="true" />
      <p>{{ t('暂无订单', 'No orders yet') }}</p>
    </div>

    <Dialog v-model:open="detailsOpen">
      <DialogContent v-if="activeOrder" class="order-details" @close-auto-focus="restoreRowFocus">
        <div class="detail-icon"><ReceiptText :size="21" aria-hidden="true" /></div>
        <DialogTitle class="order-detail-title">{{ t('订单详情', 'Order details') }}</DialogTitle>
        <DialogDescription class="order-detail-description">#{{ activeOrder.id }}</DialogDescription>
        <dl class="order-detail-fields">
          <div><dt>{{ t('客户', 'Customer') }}</dt><dd>{{ activeOrder.name }}</dd></div>
          <div><dt>{{ t('商品', 'Product') }}</dt><dd>{{ activeOrder.detail }}</dd></div>
          <div><dt>{{ t('日期', 'Date') }}</dt><dd><time :datetime="activeOrder.date">{{ formatDate(activeOrder.date) }}</time></dd></div>
          <div><dt>{{ t('金额', 'Amount') }}</dt><dd>{{ currency.format(activeOrder.value) }}</dd></div>
          <div><dt>{{ t('状态', 'Status') }}</dt><dd><span class="order-status" :data-status="activeOrder.status">{{ managementStatusLabel(activeOrder.status) }}</span></dd></div>
        </dl>
      </DialogContent>
    </Dialog>

    <div role="status" class="copy-feedback" :class="{ 'copy-feedback-visible': copyMessage }">
      {{ copyMessage }}
    </div>
  </section>
</template>

<style scoped>
.recent-orders {
  container-type: inline-size;
  min-width: 0;
  border: 1px solid var(--border, #e7eaf0);
  border-radius: 16px;
  background: var(--card, #fff);
  color: var(--foreground, #101828);
  box-shadow: 0 1px 2px #10182805;
}

.orders-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 21px 22px 19px;
}

.orders-header h2,
.order-detail-title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.4;
}

.orders-header p,
.order-detail-description {
  margin: 5px 0 0;
  color: var(--muted-foreground, #64748b);
  font-size: 0.875rem;
  line-height: 1.55;
}

.view-all {
  min-height: 36px;
}

.orders-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
  line-height: 1.4;
  text-align: left;
}

.orders-table :is(th, td) {
  padding-inline: clamp(8px, 1.2vw, 18px);
  vertical-align: middle;
}

.orders-table :is(th, td):first-child {
  padding-inline-start: 22px;
}

.orders-table :is(th, td):last-child {
  width: 1%;
  padding-inline-end: 16px;
}

.orders-table th {
  padding-block: 11px;
  border-block: 1px solid var(--border, #e7eaf0);
  background: var(--muted, #f7f8fb);
  color: var(--muted-foreground, #64748b);
  font-weight: 600;
  white-space: nowrap;
}

.orders-table td {
  height: 54px;
  border-bottom: 1px solid var(--border, #e7eaf0);
}

.orders-table tr:last-child td {
  border-bottom: 0;
}

.order-number,
.amount-cell {
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  white-space: nowrap;
}

.customer-cell {
  font-weight: 550;
}

.customer-cell,
.product-cell {
  overflow-wrap: anywhere;
}

.customer-avatar {
  --avatar-color: #6452dc;
  display: inline-grid;
  width: 30px;
  height: 30px;
  margin-inline-end: 8px;
  place-items: center;
  border-radius: 50%;
  background: var(--avatar-soft, color-mix(in srgb, var(--avatar-color) 13%, var(--card, #fff)));
  color: var(--avatar-ink, color-mix(in srgb, var(--avatar-color) 65%, var(--foreground, #101828)));
  font-size: 0.75rem;
  font-weight: 700;
  vertical-align: middle;
}

.customer-avatar[data-color="1"] { --avatar-soft: var(--ios-teal-soft); --avatar-ink: var(--ios-teal-ink); }
.customer-avatar[data-color="2"] { --avatar-soft: var(--ios-blue-soft); --avatar-ink: var(--ios-blue-ink); }
.customer-avatar[data-color="3"] { --avatar-soft: var(--ios-orange-soft); --avatar-ink: var(--ios-orange-ink); }
.customer-avatar[data-color="4"] { --avatar-color: #aa4b95; }

.date-cell {
  color: var(--muted-foreground, #64748b);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.order-status {
  --status-color: var(--muted-foreground);
  --status-ink: var(--muted-foreground);
  --status-soft: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 4px 9px;
  background: var(--status-soft);
  color: var(--status-ink);
  font-size: 0.875rem;
  font-weight: 650;
  white-space: nowrap;
}

.order-status::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--status-color);
  content: "";
}

.order-status[data-status="已完成"] {
  --status-color: var(--ios-green);
  --status-ink: var(--ios-green-ink);
  --status-soft: var(--ios-green-soft);
}

.order-status[data-status="处理中"] {
  --status-color: var(--ios-yellow);
  --status-ink: var(--ios-yellow-ink);
  --status-soft: var(--ios-yellow-soft);
}

.order-status[data-status="已发货"] {
  --status-color: var(--ios-blue);
  --status-ink: var(--ios-blue-ink);
  --status-soft: var(--ios-blue-soft);
}

.order-status[data-status="已取消"] {
  --status-color: var(--ios-red);
  --status-ink: var(--ios-red-ink);
  --status-soft: var(--ios-red-soft);
}

.order-action {
  width: 36px;
  height: 36px;
  color: var(--muted-foreground, #64748b);
}

.orders-empty {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 36px 20px 44px;
  color: var(--muted-foreground, #64748b);
}

.detail-icon {
  display: grid;
  width: 44px;
  height: 44px;
  margin-bottom: 12px;
  place-items: center;
  border-radius: 12px;
  background: color-mix(in srgb, var(--primary, #635bff) 12%, var(--card, #fff));
  color: var(--primary, #635bff);
}

.order-detail-description {
  user-select: text;
}

.order-detail-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin: 17px 0 0;
  padding-top: 17px;
  border-top: 1px solid var(--border, #e7eaf0);
  font-size: 0.875rem;
}

.order-detail-fields dt {
  margin-bottom: 4px;
  color: var(--muted-foreground, #64748b);
}

.order-detail-fields dd {
  margin: 0;
  overflow-wrap: anywhere;
  font-weight: 600;
}

.copy-feedback {
  position: fixed;
  right: max(1rem, env(safe-area-inset-right));
  bottom: max(1rem, env(safe-area-inset-bottom));
  z-index: 70;
  max-width: calc(100vw - 2rem);
  pointer-events: none;
}

.copy-feedback-visible {
  border: 1px solid var(--border, #e7eaf0);
  border-radius: 10px;
  padding: 10px 14px;
  background: var(--popover, #fff);
  color: var(--popover-foreground, #101828);
  font-size: 0.875rem;
  box-shadow: 0 8px 24px rgb(15 23 42 / 12%);
}

@media (pointer: coarse) {
  .view-all,
  .order-action,
  :global(.order-menu .menu-item) {
    min-height: 44px;
  }

  .order-action {
    min-width: 44px;
  }
}

@container (max-width: 645px) {
  .orders-header {
    padding: 16px;
  }

  .orders-table,
  .orders-table tbody {
    display: block;
  }

  .orders-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    clip: rect(0, 0, 0, 0);
    overflow: hidden;
    white-space: nowrap;
  }

  .orders-table tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 44px;
    grid-template-areas:
      "number status action"
      "customer customer customer"
      "product product product"
      "date amount amount";
    align-items: center;
    column-gap: 6px;
    row-gap: 4px;
    padding: 7px 16px 15px;
    border-top: 1px solid var(--border, #e7eaf0);
  }

  .orders-table :is(td, td:first-child, td:last-child) {
    width: auto;
    height: auto;
    padding: 0;
    border-bottom: 0;
  }

  .order-number { grid-area: number; }
  .customer-cell { grid-area: customer; }
  .product-cell { grid-area: product; color: var(--muted-foreground, #64748b); }
  .date-cell { grid-area: date; }
  .amount-cell { grid-area: amount; justify-self: end; }
  .status-cell { grid-area: status; }
  .actions-cell { grid-area: action; justify-self: end; }
}
</style>
