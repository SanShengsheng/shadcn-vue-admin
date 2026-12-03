<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowDownRight, ArrowUpRight, CalendarDays, ChevronDown, CreditCard, Download,
  ShoppingBag, UsersRound, Activity, Check,
} from 'lucide-vue-next'
import {
  DropdownMenuContent, DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuRoot, DropdownMenuTrigger, DropdownMenuItemIndicator,
} from 'reka-ui'
import { Button } from '@/components/ui/button'
import PageHeading from '@/components/layout/PageHeading.vue'
import OverviewCharts from '@/components/dashboard/OverviewCharts.vue'
import RecentOrders from '@/components/dashboard/RecentOrders.vue'
import { locale, t } from '@/data/locale'
import { getReport, reports } from '@/data/reports'

const router = useRouter()
const range = ref('30')
const exportedRange = ref('')
const exportMessage = computed(() => exportedRange.value
  ? t(`已导出最近 ${exportedRange.value} 天的经营报表`, `Exported the report for the last ${exportedRange.value} days.`)
  : '')

const activePeriod = computed(() => getReport(range.value))
const number = computed(() => new Intl.NumberFormat(locale.value))
const money = computed(() => new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
const monthAndDay = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'short', day: 'numeric', timeZone: 'UTC' }))
const cards = computed(() => {
  const report = activePeriod.value
  return [
    { label: t('总营收', 'Total revenue'), icon: CreditCard, tone: 'violet', value: `¥ ${money.value.format(report.revenue)}`, change: report.revenueChange },
    { label: t('订单数量', 'Orders'), icon: ShoppingBag, tone: 'blue', value: number.value.format(report.orders), change: report.orderChange },
    { label: t('活跃客户', 'Active customers'), icon: UsersRound, tone: 'teal', value: number.value.format(report.customers), change: report.customerChange },
    { label: t('转化率', 'Conversion rate'), icon: Activity, tone: 'orange', value: `${report.conversion.toFixed(2)}%`, change: report.conversionChange },
  ]
})

function shortDateRange(period: (typeof reports)[number]) {
  const { startDate, endDate } = period
  return `${monthAndDay.value.format(new Date(startDate))} – ${monthAndDay.value.format(new Date(endDate))}`
}

function exportReport() {
  const { startDate, endDate } = activePeriod.value
  const rows = [
    [t('指标', 'Metric'), t('本期数值', 'Current value'), t('较上期变化', 'Change vs. previous period'), t('统计区间', 'Date range')],
    ...cards.value.map((metric) => [metric.label, metric.value, `${metric.change}%`, t(`${startDate} 至 ${endDate}`, `${startDate} to ${endDate}`)]),
  ]
  const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = t(`shadcn-vue-admin-经营报表-${range.value}天.csv`, `shadcn-vue-admin-report-${range.value}-days.csv`)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 250)
  exportedRange.value = range.value
}
</script>

<template>
  <div class="dashboard">
    <PageHeading :title="t('经营概览', 'Dashboard')" :description="t('在这里查看业务表现、订单动态和客户数据。', 'Review business performance, recent orders, and customer activity.')">
      <template #actions>
      <div class="dashboard-actions">
        <DropdownMenuRoot>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" class="dashboard-period">
              <CalendarDays aria-hidden="true" /><span>{{ t(activePeriod.label, `Last ${activePeriod.value} days`) }}</span><ChevronDown class="period-chevron" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuPortal>
            <DropdownMenuContent class="menu-content dashboard-date-menu" align="end" :side-offset="8" :collision-padding="12">
              <DropdownMenuRadioGroup v-model="range">
                <DropdownMenuRadioItem v-for="period in reports" :key="period.value" :value="period.value" class="menu-item period-item" @select="exportedRange = ''">
                  <span>{{ t(period.label, `Last ${period.value} days`) }}<small>{{ shortDateRange(period) }}</small></span>
                  <DropdownMenuItemIndicator><Check :size="16" /></DropdownMenuItemIndicator>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenuPortal>
        </DropdownMenuRoot>
        <Button class="report-button" @click="exportReport"><Download aria-hidden="true" />{{ t('导出报表', 'Export') }}</Button>
      </div>
      </template>
    </PageHeading>
    <span class="sr-only" role="status">{{ exportMessage }}</span>

    <section class="metric-grid" :aria-label="t('经营指标', 'Business metrics')">
      <article v-for="card in cards" :key="card.tone" class="metric-card">
        <div class="metric-icon" :class="`metric-${card.tone}`"><component :is="card.icon" :size="21" :stroke-width="1.85" aria-hidden="true" /></div>
        <h2>{{ card.label }}</h2>
        <p :key="card.value" class="metric-value">{{ card.value }}</p>
        <div class="metric-comparison">
          <span :class="card.change >= 0 ? 'metric-up' : 'metric-down'">
            <component :is="card.change >= 0 ? ArrowUpRight : ArrowDownRight" :size="14" :stroke-width="2.4" aria-hidden="true" />
            {{ card.change > 0 ? '+' : '' }}{{ card.change.toFixed(1) }}%
          </span>
          <span>{{ t('较上一周期', 'vs. prior period') }}</span>
        </div>
      </article>
    </section>

    <OverviewCharts :period="range" />
    <RecentOrders @view-all="router.push('/orders')" />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .metric-value { animation: metric-reveal 210ms var(--motion-enter-ease, ease-out) both; }
}

@keyframes metric-reveal {
  from { opacity: .55; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
