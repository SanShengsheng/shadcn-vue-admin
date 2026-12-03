<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Bell, Check, CircleCheck, ClipboardList, Layers3, ListChecks, MessageSquare, X } from 'lucide-vue-next'
import {
  SwitchRoot, SwitchThumb, ToastClose, ToastDescription, ToastProvider, ToastRoot, ToastTitle, ToastViewport,
} from 'reka-ui'
import PageHeading from '@/components/layout/PageHeading.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import DescriptionList from '@/components/ui/DescriptionList.vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { locale, t } from '@/data/locale'
import { loadManagementRecords } from '@/data/management'

const channels = computed(() => [
  { value: 'internal', label: t('仅工作空间', 'Workspace only') },
  { value: 'team', label: t('指定成员', 'Selected members') },
  { value: 'public', label: t('公开展示', 'Public') },
])
const statusExamples = computed(() => [
  { tone: 'blue', label: t('信息', 'Info') },
  { tone: 'teal', label: t('已同步', 'Synced') },
  { tone: 'green', label: t('成功', 'Success') },
  { tone: 'yellow', label: t('处理中', 'In progress') },
  { tone: 'orange', label: t('警告', 'Warning') },
  { tone: 'red', label: t('错误', 'Error') },
] as const)
const form = reactive({ name: '华东运营组', channel: 'internal', alerts: true })
const visibilityLabel = computed(() => channels.value.find((channel) => channel.value === form.channel)?.label)
const submission = ref<typeof form>()
const submissionText = computed(() => {
  if (!submission.value) return ''
  const { name, channel, alerts } = submission.value
  const access = channels.value.find((choice) => choice.value === channel)?.label
  return `${name} · ${access} · ${alerts ? t('已开启提醒', 'Alerts on') : t('已关闭提醒', 'Alerts off')}`
})
type ToastKind = 'submission' | 'complete' | 'confirmation'
const toast = reactive<{ open: boolean; version: number; kind: ToastKind }>({ open: false, version: 0, kind: 'submission' })
const toastCopy = computed(() => ({
  submission: { title: t('表单已提交', 'Form submitted'), message: submissionText.value },
  complete: { title: t('任务已完成', 'Task complete'), message: t('工作台已保存你的演示操作。', 'Your demo action was saved.') },
  confirmation: { title: t('操作已确认', 'Action confirmed'), message: t('你已完成确认弹窗演示。', 'You completed the confirmation dialog demo.') },
})[toast.kind])
const page = ref(1)
const pageSize = ref(3)
const orders = loadManagementRecords('orders')
const visibleOrders = computed(() => orders.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const currency = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'CNY' }))
const selectedId = ref('')
const selectedOrder = computed(() => visibleOrders.value.find((order) => order.id === selectedId.value) ?? visibleOrders.value[0])
const detailItems = computed(() => {
  const order = selectedOrder.value
  return order ? [
    { label: t('订单号', 'Order ID'), value: order.id },
    { label: t('客户', 'Customer'), value: order.name },
    { label: t('商品', 'Product'), value: order.detail },
    { label: t('订单金额', 'Order amount'), value: currency.value.format(order.value) },
  ] : []
})

function showToast(kind: ToastKind) {
  Object.assign(toast, { open: true, version: toast.version + 1, kind })
}

function submitExample() {
  const name = form.name.trim()
  if (!name) return
  submission.value = { ...form, name }
  showToast('submission')
}
</script>

<template>
  <div class="examples-page">
    <PageHeading :title="t('组件示例', 'Component Examples')" :description="t('试用后台共用的表单、反馈与数据展示组件。', 'Try the forms, feedback, and data display components used in this admin panel.')" />

    <div class="examples-grid">
      <section class="example-card" aria-labelledby="example-form-title">
        <header class="example-heading">
          <span class="example-icon"><ListChecks :size="19" aria-hidden="true" /></span>
          <div><h2 id="example-form-title">{{ t('表单控件', 'Form controls') }}</h2><p>{{ t('输入框、Select 下拉框和开关。', 'Text input, select, and switch.') }}</p></div>
        </header>
        <form class="example-form" @submit.prevent="submitExample">
          <div class="demo-fields">
            <div class="demo-field">
              <label for="example-team-name">{{ t('团队名称', 'Team name') }}</label>
              <input id="example-team-name" v-model="form.name" class="demo-input" maxlength="60" required />
            </div>
            <div class="demo-field">
              <label for="example-visibility">{{ t('可见范围', 'Visibility') }}</label>
              <Select v-model="form.channel">
                <SelectTrigger id="example-visibility"><SelectValue>{{ visibilityLabel }}</SelectValue></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="channel in channels" :key="channel.value" :value="channel.value">{{ channel.label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div class="demo-switch-row">
            <div><label for="example-alerts">{{ t('接收活动提醒', 'Activity alerts') }}</label><p>{{ t('订阅团队的最新动态。', 'Get notified about team activity.') }}</p></div>
            <SwitchRoot id="example-alerts" v-model="form.alerts" class="demo-switch"><SwitchThumb class="demo-switch-thumb" /></SwitchRoot>
          </div>
          <div class="demo-form-actions">
            <Button type="submit">{{ t('提交示例', 'Submit example') }}</Button>
            <p v-if="submissionText" class="demo-result" role="status"><Check :size="15" aria-hidden="true" />{{ submissionText }}</p>
          </div>
        </form>
      </section>

      <section class="example-card" aria-labelledby="example-feedback-title">
        <header class="example-heading">
          <span class="example-icon"><Layers3 :size="19" aria-hidden="true" /></span>
          <div><h2 id="example-feedback-title">{{ t('提示与弹层', 'Feedback and dialogs') }}</h2><p>{{ t('演示非打断式反馈与确认操作。', 'Try a brief notification or confirm an action.') }}</p></div>
        </header>
        <ul class="feedback-list">
          <li>
            <span class="feedback-icon"><Bell :size="18" aria-hidden="true" /></span>
            <div class="feedback-copy"><h3>{{ t('消息提示', 'Toast notification') }}</h3><p>{{ t('在页面角落显示操作结果。', 'Show the result of an action in the corner of the page.') }}</p></div>
            <Button variant="outline" @click="showToast('complete')">{{ t('显示消息', 'Show toast') }}</Button>
          </li>
          <li>
            <span class="feedback-icon"><MessageSquare :size="18" aria-hidden="true" /></span>
            <div class="feedback-copy"><h3>{{ t('确认弹窗', 'Confirmation dialog') }}</h3><p>{{ t('提交前请用户确认。', 'Ask for confirmation before submitting.') }}</p></div>
            <Dialog>
              <DialogTrigger as-child><Button variant="outline">{{ t('打开弹窗', 'Open dialog') }}</Button></DialogTrigger>
              <DialogContent>
                <DialogTitle class="dialog-title">{{ t('确认提交示例', 'Confirm submission') }}</DialogTitle>
                <DialogDescription class="dialog-description">{{ t('确认后会显示一条完成提示。', 'Confirm to see a completion message.') }}</DialogDescription>
                <div class="demo-dialog-actions">
                  <DialogClose as-child><Button variant="outline">{{ t('取消', 'Cancel') }}</Button></DialogClose>
                  <DialogClose as-child><Button @click="showToast('confirmation')">{{ t('确认', 'Confirm') }}</Button></DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          </li>
        </ul>
        <ul class="example-statuses" :aria-label="t('状态色', 'Status colors')">
          <li
            v-for="status in statusExamples"
            :key="status.tone"
            :style="{
              '--example-status-dot': `var(--ios-${status.tone})`,
              '--example-status-ink': `var(--ios-${status.tone}-ink)`,
              '--example-status-soft': `var(--ios-${status.tone}-soft)`,
            }"
          >{{ status.label }}</li>
        </ul>
      </section>

      <section class="example-card data-example" aria-labelledby="example-data-title">
        <header class="example-heading">
          <span class="example-icon"><ClipboardList :size="19" aria-hidden="true" /></span>
          <div><h2 id="example-data-title">{{ t('列表与详情', 'List and details') }}</h2><p>{{ t('分页浏览模拟订单，点选记录查看详情。', 'Browse the sample orders and select one to see its details.') }}</p></div>
        </header>
        <div class="sample-data">
          <ul v-if="visibleOrders.length" class="sample-orders" :aria-label="t('模拟订单', 'Sample orders')">
            <li v-for="order in visibleOrders" :key="order.id">
              <button type="button" :aria-pressed="selectedOrder?.id === order.id" @click="selectedId = order.id">
                <span>{{ order.id }}</span><strong>{{ order.name }}</strong>
              </button>
            </li>
          </ul>
          <div v-if="detailItems.length" class="sample-description">
            <DescriptionList :items="detailItems" :columns="2" />
          </div>
        </div>
        <AppPagination v-model:page="page" v-model:page-size="pageSize" :total="orders.length" :page-sizes="[3, 5, 8]" />
      </section>
    </div>

    <ToastProvider :duration="3500" swipe-direction="right" :label="t('通知', 'Notification')">
      <ToastRoot :key="toast.version" v-model:open="toast.open" class="example-toast">
        <CircleCheck :size="20" class="toast-icon" aria-hidden="true" />
        <div><ToastTitle class="toast-title">{{ toastCopy.title }}</ToastTitle><ToastDescription class="toast-copy">{{ toastCopy.message }}</ToastDescription></div>
        <ToastClose class="toast-close" :aria-label="t('关闭消息', 'Dismiss notification')"><X :size="17" aria-hidden="true" /></ToastClose>
      </ToastRoot>
      <Teleport to="body"><ToastViewport class="examples-toasts" :label="t('操作消息', 'Action notifications')" /></Teleport>
    </ToastProvider>
  </div>
</template>

<style scoped>
.examples-page { display: grid; gap: 22px; min-width: 0; container: examples / inline-size; }
.examples-grid { display: grid; grid-template-columns: minmax(0, 1.13fr) minmax(0, 1fr); gap: 18px; }
.example-card { min-width: 0; padding: 21px; border: 1px solid var(--border); border-radius: 15px; background: var(--card); }
.example-heading { display: flex; align-items: center; gap: 11px; }
.example-icon, .feedback-icon { display: grid; flex: none; width: 39px; height: 39px; place-items: center; border-radius: 10px; background: var(--secondary); color: var(--primary); }
.example-heading h2 { color: var(--foreground); font-size: 17px; font-weight: 700; }
.example-heading p, .demo-switch-row p, .feedback-copy p { margin-top: 3px; color: var(--muted-foreground); font-size: 13px; line-height: 1.55; }
.example-form, .feedback-list { display: grid; gap: 16px; margin-top: 20px; }
.demo-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.demo-field { display: grid; gap: 6px; min-width: 0; }
.demo-field label, .demo-switch-row label { color: var(--foreground); font-size: 14px; font-weight: 650; }
.demo-input { width: 100%; min-width: 0; min-height: 40px; padding: 0 11px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); font-size: 14px; }
.demo-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--page-bg); }
.demo-switch { display: flex; flex: none; align-items: center; width: 42px; height: 25px; padding: 3px; border: 1px solid var(--input); border-radius: 100px; background: var(--muted); transition: background-color .16s; }
.demo-switch[data-state="checked"] { border-color: var(--primary-action); background: var(--primary-action); }
.demo-switch-thumb { display: block; width: 17px; height: 17px; border-radius: 50%; background: var(--muted-foreground); transition: transform .16s; }
.demo-switch[data-state="checked"] .demo-switch-thumb { transform: translateX(17px); background: var(--primary-foreground); }
.demo-form-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.demo-result { display: flex; align-items: center; gap: 5px; color: var(--ios-green-ink); font-size: 13px; }
.demo-result svg { flex: none; }
.feedback-list { gap: 10px; }
.feedback-list li { display: flex; align-items: center; gap: 10px; padding: 12px; border: 1px solid var(--border); border-radius: 10px; }
.feedback-icon { width: 34px; height: 34px; background: var(--muted); color: var(--muted-foreground); }
.feedback-copy { flex: 1; min-width: 0; }
.feedback-copy h3 { font-size: 14px; font-weight: 650; }
.example-statuses { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 15px; }
.example-statuses li { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 7px; color: var(--example-status-ink); background: var(--example-status-soft); font-size: 12px; font-weight: 600; }
.example-statuses li::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--example-status-dot); }
.demo-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
.data-example { display: grid; gap: 15px; grid-column: 1 / -1; }
.sample-data { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 14px; }
.sample-orders { display: grid; align-self: start; gap: 5px; }
.sample-orders button { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 40px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; font-size: 14px; text-align: left; }
.sample-orders button:hover, .sample-orders button[aria-pressed="true"] { background: var(--accent); color: var(--accent-foreground); border-color: color-mix(in srgb, var(--primary) 28%, var(--border)); }
.sample-orders button span { font-variant-numeric: tabular-nums; }
.sample-description { display: flex; min-width: 0; align-items: flex-start; padding: 10px 13px; border: 1px solid var(--border); border-radius: 9px; background: var(--page-bg); }
.sample-description > * { width: 100%; }
@container examples (max-width: 705px) { .examples-grid { grid-template-columns: minmax(0, 1fr); } }
@container examples (max-width: 450px) {
  .example-card { padding: 15px; }
  .demo-fields, .sample-data { grid-template-columns: minmax(0, 1fr); }
  .feedback-list li { padding: 8px; gap: 8px; }
  .feedback-icon { display: none; }
}
@media (pointer: coarse) {
  .demo-input { min-height: 44px; font-size: 16px; }
  .sample-orders button, .demo-form-actions button, .feedback-list button { min-height: 44px; }
}
</style>

<style>
.examples-toasts { position: fixed; z-index: 70; right: max(14px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); width: min(350px, calc(100% - 28px)); }
.example-toast { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 9px; padding: 12px; border: 1px solid var(--border); border-radius: 11px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 8px 25px #121b374d; }
.example-toast .toast-icon { margin-top: 2px; color: var(--ios-green-ink); }
.example-toast .toast-title { font-size: 14px; font-weight: 700; }
.example-toast .toast-copy { color: var(--muted-foreground); margin-top: 3px; font-size: 13px; overflow-wrap: anywhere; }
.example-toast .toast-close { display: grid; width: 28px; height: 28px; place-items: center; border-radius: 6px; color: var(--muted-foreground); }
.example-toast .toast-close:hover { background: var(--muted); }

@media (prefers-reduced-motion: no-preference) {
  .example-toast[data-state="open"] { animation: example-toast-in .18s var(--motion-enter-ease) both; }
  .example-toast[data-state="closed"] { animation: example-toast-out .12s ease-in both; }
}
@keyframes example-toast-in { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
@keyframes example-toast-out { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(5px); } }
</style>
