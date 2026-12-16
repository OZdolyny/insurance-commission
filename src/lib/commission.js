// Commission math shared by the policy form, the commission list and the dashboard.

// Three numbers per policy:
//   discount         = amount - paid (what the agent gave the client)
//   gross commission = amount x rate, 0 with "no commission" (stored by the database as gross_commission_amount)
//   net commission   = gross - discount, never below 0 (stored as commission_amount)

export function calculateDiscount({ amount, paidAmount }) {
  const policyAmount = parseFloat(amount)
  const paid = parseFloat(paidAmount)
  if (Number.isNaN(policyAmount) || Number.isNaN(paid)) return 0
  return round2(policyAmount - paid)
}

// Same rounding as the database column: ROUND(amount * commission_rate, 2)
export function calculateGrossCommission({ amount, rate, noCommission = false }) {
  if (noCommission) return 0
  const policyAmount = parseFloat(amount)
  const commissionRate = parseFloat(rate)
  if (Number.isNaN(policyAmount) || Number.isNaN(commissionRate)) return 0
  return round2(policyAmount * commissionRate)
}

// Net commission = policy amount x rate, minus any discount the agent gave (amount - paid), never below 0.
export function calculateCommission({ amount, paidAmount, rate, noCommission = false }) {
  if (noCommission) return 0
  const policyAmount = parseFloat(amount)
  const paid = parseFloat(paidAmount)
  const commissionRate = parseFloat(rate)
  if ([policyAmount, paid, commissionRate].some((n) => Number.isNaN(n))) return 0

  const discount = policyAmount - paid
  const fullCommission = policyAmount * commissionRate
  return Math.max(0, round2(fullCommission - discount))
}

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

// Net commission of a client_policies row
export function netCommissionOf(row) {
  return parseFloat(row.commission_amount) || 0
}

// Gross commission of a client_policies row
export function grossCommissionOf(row) {
  return parseFloat(row.gross_commission_amount) || 0
}

// Sums the net commission (commission_amount)
export function sumCommission(rows) {
  return round2(rows.reduce((sum, row) => sum + netCommissionOf(row), 0))
}

export function sumGrossCommission(rows) {
  return round2(rows.reduce((sum, row) => sum + grossCommissionOf(row), 0))
}

// Totals by payment status for a list of policies. total/paid/pending are net; gross* are gross.
export function commissionTotals(rows) {
  const paidRows = rows.filter((row) => row.payment_status === 'paid')
  const pendingRows = rows.filter((row) => row.payment_status === 'pending')
  return {
    total: sumCommission(rows),
    paid: sumCommission(paidRows),
    pending: sumCommission(pendingRows),
    grossTotal: sumGrossCommission(rows),
    grossPaid: sumGrossCommission(paidRows),
    grossPending: sumGrossCommission(pendingRows),
    count: rows.length,
    paidCount: paidRows.length,
    pendingCount: pendingRows.length,
  }
}

// Rates are stored as decimals (0.15) but entered and shown as percentages (15)
export function rateToPercent(rate) {
  const value = parseFloat(rate)
  if (Number.isNaN(value)) return ''
  return String(round2(value * 100))
}

export function percentToRate(percent) {
  const value = parseFloat(percent)
  if (Number.isNaN(value)) return null
  return Math.round(value * 100) / 10000
}

export function formatRate(rate) {
  const value = parseFloat(rate)
  return Number.isNaN(value) ? '-' : `${(value * 100).toFixed(2)}%`
}
