export const reports = [
  {
    value: '7', label: '最近 7 天', startDate: '2026-11-26', endDate: '2026-12-02',
    revenue: 36824.50, revenueChange: 8.4, orders: 329, orderChange: 6.2,
    customers: 806, customerChange: 4.8, conversion: 3.52, conversionChange: -1.8,
    dates: ['11/26', '11/27', '11/28', '11/29', '11/30', '12/01', '12/02'],
    current: [37, 54, 41, 58, 53, 75, 70], previous: [25, 33, 29, 40, 37, 48, 44],
    scale: 8, visitors: 6216, sources: [39, 29, 23, 9],
  },
  {
    value: '30', label: '最近 30 天', startDate: '2026-11-03', endDate: '2026-12-02',
    revenue: 128450, revenueChange: 12.8, orders: 1286, orderChange: 8.2,
    customers: 3642, customerChange: 16.4, conversion: 3.68, conversionChange: -0.6,
    dates: ['11/03', '11/08', '11/13', '11/18', '11/23', '11/28', '12/02'],
    current: [30, 46, 38, 66, 58, 84, 77], previous: [20, 32, 27, 47, 39, 56, 51],
    scale: 32, visitors: 24892, sources: [42, 28, 18, 12],
  },
  {
    value: '90', label: '最近 90 天', startDate: '2026-09-04', endDate: '2026-12-02',
    revenue: 387915.50, revenueChange: 19.6, orders: 3781, orderChange: 10.7,
    customers: 8295, customerChange: 21.8, conversion: 3.91, conversionChange: 2.5,
    dates: ['09/04', '09/19', '10/04', '10/19', '11/03', '11/18', '12/02'],
    current: [34, 51, 47, 69, 61, 83, 93], previous: [21, 40, 34, 45, 50, 57, 63],
    scale: 80, visitors: 71943, sources: [43, 25, 17, 15],
  },
]

export function getReport(period: string) {
  return reports.find((report) => report.value === period) ?? reports[1]
}

export function allocateRevenue(total: number, weights: number[]) {
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  const totalCents = Math.round(total * 100)
  let remainingCents = totalCents
  return weights.map((weight, index) => {
    const cents = index === weights.length - 1
      ? remainingCents
      : Math.round(totalCents * weight / totalWeight)
    remainingCents -= cents
    return cents / 100
  })
}
