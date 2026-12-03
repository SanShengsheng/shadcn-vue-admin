<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { locale, t } from '@/data/locale'
import { allocateRevenue, getReport } from '@/data/reports'

const props = withDefaults(defineProps<{ period?: string }>(), { period: '30' })

const sourceNames = computed(() => [
  t('直接访问', 'Direct'),
  t('自然搜索', 'Organic search'),
  t('社交媒体', 'Social media'),
  t('外部引荐', 'Referrals'),
])
const sourceColors = ['#635bff', 'var(--ios-blue)', 'var(--ios-teal)', '#b7b0fa']
const report = computed(() => {
  const period = getReport(props.period)
  return {
    ...period,
    current: allocateRevenue(period.revenue, period.current),
    previous: allocateRevenue(period.revenue / (1 + period.revenueChange / 100), period.previous),
  }
})
const levels = computed(() => [1, .75, .5, .25, 0].map((fraction) => fraction * report.value.scale))
const width = 600
const height = 165
const activePoint = ref<number | null>(null)
const activeSource = ref<number | null>(null)
const gradientId = `revenue-${useId()}`
const currency = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol' }))
const visitorNumber = computed(() => new Intl.NumberFormat(locale.value))

function verticalPercent(value: number) {
  return 100 - value / (report.value.scale * 10)
}

function chartPoint(value: number, index: number, length: number) {
  return { x: index * width / (length - 1), y: height * verticalPercent(value) / 100 }
}

function smoothLine(values: number[]) {
  const points = values.map((value, index) => chartPoint(value, index, values.length))
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const start = points[index - 1]
    const before = points[index - 2] ?? start
    const after = points[index + 1] ?? point
    const minY = Math.min(start.y, point.y)
    const maxY = Math.max(start.y, point.y)
    const startY = Math.max(minY, Math.min(maxY, start.y + (point.y - before.y) / 6))
    const endY = Math.max(minY, Math.min(maxY, point.y - (after.y - start.y) / 6))
    return `${path} C ${start.x + (point.x - before.x) / 6} ${startY} ${point.x - (after.x - start.x) / 6} ${endY} ${point.x} ${point.y}`
  }, '')
}

const currentPath = computed(() => smoothLine(report.value.current))
const previousPath = computed(() => smoothLine(report.value.previous))
const areaPath = computed(() => `${currentPath.value} L ${width} ${height} H 0 Z`)

const point = computed(() => {
  if (activePoint.value === null) return null
  const index = activePoint.value
  return {
    index,
    date: report.value.dates[index],
    current: report.value.current[index],
    previous: report.value.previous[index],
    left: index * 100 / (report.value.dates.length - 1),
  }
})

const sources = computed(() => {
  const circumference = 2 * Math.PI * 61
  let cumulativeShare = 0
  return report.value.sources.map((value, index) => {
    const arcLength = value * circumference / 100
    const startCount = Math.round(report.value.visitors * cumulativeShare / 100)
    const offset = -cumulativeShare * circumference / 100 - 2
    cumulativeShare += value
    const segment = {
      name: sourceNames.value[index],
      color: sourceColors[index],
      value,
      count: Math.round(report.value.visitors * cumulativeShare / 100) - startCount,
      length: arcLength - 4,
      rest: circumference - arcLength + 4,
      offset,
    }
    return segment
  })
})

const selectedSource = computed(() => activeSource.value === null ? null : sources.value[activeSource.value])

function trackPoint(event: PointerEvent) {
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
  if (bounds.width === 0) return
  const progress = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width))
  activePoint.value = Math.round(progress * (report.value.dates.length - 1))
}

function leaveGraph(event: PointerEvent) {
  if (event.pointerType !== 'touch') activePoint.value = null
}

function movePoint(event: KeyboardEvent, index: number) {
  const last = report.value.dates.length - 1
  const positions: Record<string, number> = {
    ArrowLeft: Math.max(0, index - 1),
    ArrowRight: Math.min(last, index + 1),
    Home: 0,
    End: last,
  }
  if (event.key === 'Escape') {
    activePoint.value = null
    return
  }
  const position = positions[event.key]
  if (position === undefined) return
  event.preventDefault()
  const buttons = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')
  buttons?.[position]?.focus()
}

watch(() => props.period, () => {
  activePoint.value = null
  activeSource.value = null
})
</script>

<template>
  <div class="overview-container"><div class="overview-charts">
    <section class="chart-card" :aria-label="t('营收趋势', 'Revenue trend')">
      <header class="chart-header">
        <div>
          <h2>{{ t('营收趋势', 'Revenue trend') }}</h2>
          <p>{{ t('对比本期与上期的营收表现', 'Compare revenue across the two periods') }}</p>
        </div>
        <div class="revenue-legend" :aria-label="t('图例', 'Legend')">
          <span><i class="legend-current" aria-hidden="true" />{{ t('本期', 'Current') }}</span>
          <span><i class="legend-previous" aria-hidden="true" />{{ t('上期', 'Previous') }}</span>
        </div>
      </header>

      <div class="revenue">
        <div class="y-labels" aria-hidden="true">
          <span v-for="level in levels" :key="level">¥{{ level }}k</span>
        </div>
        <div class="graph-column">
          <div
            class="revenue-graph"
            role="group"
            :aria-label="t('本期和上期营收，可使用方向键查看日期', 'Current and previous revenue. Use the arrow keys to browse dates.')"
            @pointermove="trackPoint"
            @pointerdown="trackPoint"
            @pointerleave="leaveGraph"
            @pointercancel="activePoint = null"
          >
            <div class="grid-lines" aria-hidden="true"><i v-for="level in levels" :key="level" /></div>
            <svg :key="period" :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true" class="revenue-svg">
              <defs>
                <linearGradient :id="gradientId" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" class="revenue-stop" stop-opacity=".19" />
                  <stop offset="100%" class="revenue-stop" stop-opacity=".015" />
                </linearGradient>
              </defs>
              <path :d="areaPath" :fill="`url(#${gradientId})`" />
              <path :d="previousPath" class="previous-path" />
              <path :d="currentPath" class="current-path" />
            </svg>
            <div v-if="point" class="active-rule" :style="{ left: `${point.left}%` }" aria-hidden="true" />
            <button
              v-for="(value, index) in report.current"
              :key="report.dates[index]"
              type="button"
              class="graph-point"
              :class="{ 'point-active': point?.index === index }"
              :style="{ left: `${index * 100 / (report.dates.length - 1)}%`, top: `${verticalPercent(value)}%` }"
              :aria-label="t(
                `${report.dates[index]}，本期 ${currency.format(value)}，上期 ${currency.format(report.previous[index])}`,
                `${report.dates[index]}, current ${currency.format(value)}, previous ${currency.format(report.previous[index])}`
              )"
              @focus="activePoint = index"
              @blur="activePoint = null"
              @click="activePoint = index"
              @keydown="movePoint($event, index)"
            />
            <div
              v-if="point"
              class="graph-tooltip"
              :class="{ 'tooltip-end': point.index > 3 }"
              :style="{ '--point-left': `${point.left}%`, top: `${Math.min(55, verticalPercent(point.current))}%` }"
              aria-hidden="true"
            >
              <strong>{{ point.date }}</strong>
              <span><i class="legend-current" />{{ t('本期', 'Current') }} <b>{{ currency.format(point.current) }}</b></span>
              <span><i class="legend-previous" />{{ t('上期', 'Previous') }} <b>{{ currency.format(point.previous) }}</b></span>
            </div>
          </div>

          <div class="x-labels" aria-hidden="true">
            <span v-for="(date, index) in report.dates" :key="date" :style="{ left: `${index * 100 / (report.dates.length - 1)}%` }">{{ date }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="chart-card traffic-card" :aria-label="t('流量来源', 'Traffic sources')">
      <header class="chart-header">
        <div>
          <h2>{{ t('流量来源', 'Traffic sources') }}</h2>
          <p>{{ t('按访客来源统计', 'Visitors by source') }}</p>
        </div>
      </header>

      <div class="traffic-ring">
        <svg :key="period" viewBox="0 0 160 160" aria-hidden="true">
          <circle
            v-for="(source, index) in sources"
            :key="source.color"
            cx="80"
            cy="80"
            r="61"
            fill="none"
            stroke-width="20"
            class="traffic-segment"
            :class="{ 'segment-muted': activeSource !== null && activeSource !== index }"
            :style="{ stroke: source.color }"
            :stroke-dasharray="`${source.length} ${source.rest}`"
            :stroke-dashoffset="source.offset"
            transform="rotate(-90 80 80)"
          />
        </svg>
        <div class="traffic-total" aria-live="polite">
          <strong>{{ visitorNumber.format(selectedSource?.count ?? report.visitors) }}</strong>
          <span>{{ selectedSource?.name ?? t('访客总数', 'Total visitors') }}</span>
        </div>
      </div>

      <div class="traffic-legend" :aria-label="t('访客来源及占比', 'Visitor sources and shares')">
        <button
          v-for="(source, index) in sources"
          :key="source.color"
          type="button"
          :aria-pressed="activeSource === index"
          :class="{ 'source-active': activeSource === index }"
          @click="activeSource = activeSource === index ? null : index"
        >
          <i :style="{ backgroundColor: source.color }" aria-hidden="true" />
          <span>{{ source.name }}</span>
          <strong>{{ source.value }}%</strong>
        </button>
      </div>
    </section>
  </div></div>
</template>

<style scoped>
.overview-container {
  container: overview / inline-size;
}

.overview-charts {
  display: grid;
  grid-template-columns: minmax(0, 2.05fr) minmax(0, 1fr);
  gap: 20px;
}

.chart-card {
  min-width: 0;
  min-height: 322px;
  padding: 22px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 16px;
  box-shadow: 0 1px 2px #10182805;
}

.chart-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.chart-header h2 {
  margin: 0;
  color: var(--foreground);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.45;
}

.chart-header p {
  margin: 5px 0 0;
  color: var(--muted-foreground);
  font-size: 13px;
  line-height: 1.5;
}

.revenue-legend {
  display: flex;
  align-items: center;
  gap: 15px;
  padding-top: 6px;
  color: var(--muted-foreground);
  font-size: 12px;
  white-space: nowrap;
}

.revenue-legend span,
.graph-tooltip span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-current,
.legend-previous {
  display: inline-block;
  flex-shrink: 0;
  width: 14px;
  border-top: 2px solid var(--primary);
}

.legend-previous {
  border-top-color: color-mix(in srgb, var(--primary) 56%, var(--card));
  border-top-style: dashed;
}

.revenue {
  display: grid;
  grid-template-columns: 49px minmax(0, 1fr);
  margin: 30px 9px 0 0;
  color: var(--muted-foreground);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.y-labels {
  position: relative;
  display: flex;
  height: 177px;
  flex-direction: column;
  justify-content: space-between;
  transform: translateY(-6px);
  line-height: 12px;
}

.revenue-graph {
  position: relative;
  height: 165px;
  touch-action: pan-y;
}

.grid-lines {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.grid-lines i {
  border-top: 1px solid var(--border);
}

.revenue-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.previous-path,
.current-path {
  fill: none;
  stroke: var(--primary);
  stroke-width: 2.5px;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}

.previous-path {
  stroke: color-mix(in srgb, var(--primary) 56%, var(--card));
  stroke-width: 1.75px;
  stroke-dasharray: 5px 6px;
}

.active-rule {
  position: absolute;
  inset-block: 0;
  border-left: 1px dashed var(--ring);
  pointer-events: none;
}

.graph-point {
  position: absolute;
  width: 24px;
  height: 24px;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  cursor: pointer;
}

.graph-point::before {
  position: absolute;
  inset: 6px;
  background: var(--card);
  border: 2px solid var(--primary);
  border-radius: 50%;
  content: '';
  opacity: 0;
}

.graph-point:hover::before,
.graph-point:focus-visible::before,
.graph-point.point-active::before {
  opacity: 1;
}

.graph-tooltip {
  position: absolute;
  left: var(--point-left);
  z-index: 1;
  display: grid;
  min-width: 125px;
  gap: 4px;
  padding: 8px 10px;
  color: var(--muted-foreground);
  background: var(--popover);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: 0 8px 20px #17213c16;
  transform: translate(12px, -35%);
  pointer-events: none;
}

.graph-tooltip b {
  margin-left: auto;
  color: var(--foreground);
}

.tooltip-end {
  transform: translate(calc(-100% - 12px), -35%);
}

.x-labels {
  position: relative;
  height: 18px;
  margin-top: 12px;
  white-space: nowrap;
}

.x-labels span {
  position: absolute;
  transform: translateX(-50%);
}

.traffic-ring {
  position: relative;
  width: 148px;
  height: 148px;
  margin: 10px auto 8px;
}

.traffic-ring svg {
  display: block;
  width: 100%;
  height: 100%;
}

.traffic-segment {
  transition: opacity 160ms ease;
}

@media (prefers-reduced-motion: no-preference) {
  .revenue-svg, .traffic-ring svg { animation: chart-reveal 260ms var(--motion-enter-ease, ease-out) both; }
  .graph-tooltip { animation: chart-tooltip-reveal 130ms ease-out both; }
}

@keyframes chart-reveal {
  from { opacity: .35; }
  to { opacity: 1; }
}

@keyframes chart-tooltip-reveal {
  from { opacity: 0; }
  to { opacity: 1; }
}

.segment-muted {
  opacity: .24;
}

.traffic-total {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: var(--muted-foreground);
  font-size: 12px;
  pointer-events: none;
}

.traffic-total strong {
  color: var(--foreground);
  font-size: 23px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  letter-spacing: -.025em;
}

.traffic-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px 12px;
}

.traffic-legend button {
  display: flex;
  min-width: 0;
  min-height: 31px;
  align-items: center;
  gap: 7px;
  padding: 3px 4px;
  color: var(--muted-foreground);
  background: transparent;
  border: 0;
  border-radius: 7px;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.traffic-legend button span { min-width: 0; overflow-wrap: anywhere; }

.traffic-legend button:hover,
.traffic-legend button.source-active {
  background: var(--accent);
}

.traffic-legend button:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}

.traffic-legend i {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
}

.traffic-legend strong {
  margin-left: auto;
  color: var(--foreground);
  font-weight: 650;
}

.revenue-stop { stop-color: var(--primary); }

@container overview (max-width: 880px) {
  .overview-charts { grid-template-columns: minmax(0, 1.55fr) minmax(235px, 1fr); }
}

@container overview (max-width: 740px) {
  .traffic-card { padding-inline: 18px; }
  .traffic-legend { column-gap: 6px; }
  .traffic-legend button { gap: 4px; }
}

@container overview (max-width: 630px) {
  .overview-charts { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .chart-card { min-height: 0; padding: 16px; }
  .revenue { grid-template-columns: 39px minmax(0, 1fr); margin-top: 24px; }
  .traffic-legend button { min-height: 44px; font-size: 13px; }
  .revenue-legend { gap: 8px; }
  .revenue-legend span { gap: 4px; }
  .revenue-legend i { width: 11px; }
}

@media (any-pointer: coarse) {
  .traffic-legend button { min-height: 44px; }
}

@container overview (max-width: 380px) {
  .graph-tooltip { transform: translate(calc(-1 * var(--point-left)), -35%); }
}

@container overview (max-width: 340px) {
  .revenue { margin-right: 6px; font-size: 11px; }
  .x-labels span:nth-child(even) { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .traffic-segment { transition: none; }
}
</style>
