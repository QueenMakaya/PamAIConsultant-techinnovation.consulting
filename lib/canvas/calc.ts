// Deterministic numbers for the canvas. The AI never computes these: it reads
// them. Everything here runs in the browser and on the server.

import { ASSET_KINDS, JOINT, type Item } from "./types"

const v = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? n : 0)

// A mortgage or HELOC: secured on a property. Everything else is "consumer"
// debt (cards, lines of credit, car and personal loans, tax owing).
export const isSecured = (i: Item) =>
  i.kind === "Debt" && (!!i.linkedTo?.trim() || /mortgage|hypoth|heloc|marge hypoth/i.test(`${i.accountType} ${i.name}`))

export type Summary = {
  assets: number
  liabilities: number
  netWorth: number
  byKind: Record<string, number>
  monthlyIncome: number
  monthlyExpenses: number
  monthlyDebtPayments: number
  freeCashFlow: number
  savingsRate: number | null
  debtToIncome: number | null
  emergencyMonths: number | null
  monthlyInterest: number
  consumerDebt: number
  consumerInterest: number
  weightedDebtRate: number | null
  highInterestDebt: number
  receivables: number
  properties: { name: string; value: number; owed: number; equity: number; ltv: number | null }[]
  byOwner: { owner: string; assets: number; liabilities: number; netWorth: number; income: number }[]
}

export function filterByOwner(items: Item[], owner: string): Item[] {
  if (owner === "all") return items
  return items.filter((i) => (i.owner || JOINT) === owner)
}

export function summarize(items: Item[]): Summary {
  const byKind: Record<string, number> = {}
  let assets = 0
  let liabilities = 0
  let monthlyIncome = 0
  let monthlyExpenses = 0
  let monthlyDebtPayments = 0
  let monthlyInterest = 0
  let rateWeighted = 0
  let highInterestDebt = 0
  let receivables = 0
  let consumerDebt = 0
  let consumerInterest = 0

  for (const i of items) {
    if (ASSET_KINDS.includes(i.kind)) {
      assets += v(i.value)
      byKind[i.kind] = (byKind[i.kind] ?? 0) + v(i.value)
    } else if (i.kind === "Debt") {
      liabilities += v(i.value)
      monthlyDebtPayments += v(i.monthly)
      monthlyInterest += (v(i.value) * v(i.rate)) / 1200
      rateWeighted += v(i.value) * v(i.rate)
      if (v(i.rate) >= 8) highInterestDebt += v(i.value)
      if (!isSecured(i)) {
        consumerDebt += v(i.value)
        consumerInterest += (v(i.value) * v(i.rate)) / 1200
      }
    } else if (i.kind === "Income") {
      monthlyIncome += v(i.monthly)
    } else if (i.kind === "Expense") {
      monthlyExpenses += v(i.monthly)
    } else if (i.kind === "Invoice") {
      receivables += v(i.value)
    }
  }

  const freeCashFlow = monthlyIncome - monthlyExpenses - monthlyDebtPayments
  const burn = monthlyExpenses + monthlyDebtPayments

  const properties = items
    .filter((i) => i.kind === "Property")
    .map((p) => {
      const owed = items
        .filter((d) => d.kind === "Debt" && d.linkedTo && d.linkedTo.trim().toLowerCase() === p.name.trim().toLowerCase())
        .reduce((s, d) => s + v(d.value), 0)
      return {
        name: p.name,
        value: v(p.value),
        owed,
        equity: v(p.value) - owed,
        ltv: v(p.value) > 0 ? owed / v(p.value) : null,
      }
    })

  const owners = Array.from(new Set(items.map((i) => i.owner || JOINT)))
  const byOwner = owners.map((owner) => {
    const s = items.filter((i) => (i.owner || JOINT) === owner)
    const a = s.filter((i) => ASSET_KINDS.includes(i.kind)).reduce((t, i) => t + v(i.value), 0)
    const l = s.filter((i) => i.kind === "Debt").reduce((t, i) => t + v(i.value), 0)
    const inc = s.filter((i) => i.kind === "Income").reduce((t, i) => t + v(i.monthly), 0)
    return { owner, assets: a, liabilities: l, netWorth: a - l, income: inc }
  })

  return {
    assets,
    liabilities,
    netWorth: assets - liabilities,
    byKind,
    monthlyIncome,
    monthlyExpenses,
    monthlyDebtPayments,
    freeCashFlow,
    savingsRate: monthlyIncome > 0 ? freeCashFlow / monthlyIncome : null,
    debtToIncome: monthlyIncome > 0 ? monthlyDebtPayments / monthlyIncome : null,
    emergencyMonths: burn > 0 ? v(byKind.Cash) / burn : null,
    monthlyInterest,
    consumerDebt,
    consumerInterest,
    weightedDebtRate: liabilities > 0 ? rateWeighted / liabilities : null,
    highInterestDebt,
    receivables,
    properties,
    byOwner,
  }
}

// ---------- Debt payoff ----------

export type Strategy = "avalanche" | "snowball" | "minimums"

export type PayoffResult = {
  strategy: Strategy
  months: number | null // null = never paid off within 50 years
  totalInterest: number
  order: { name: string; month: number | null }[]
  timeline: number[] // total balance at the start of each month (sampled)
}

type D = { name: string; balance: number; rate: number; min: number; paidAt: number | null }

// A debt with no minimum on file gets a typical card-style minimum so the
// simulation never stalls: interest + 1% of the balance, at least $10.
function minimumFor(i: Item): number {
  const bal = v(i.value)
  const interest = (bal * v(i.rate)) / 1200
  return v(i.monthly) > 0 ? v(i.monthly) : Math.max(10, interest + bal * 0.01)
}

export function simulatePayoff(items: Item[], strategy: Strategy, extra = 0, includeSecured = true): PayoffResult {
  const debts: D[] = items
    .filter((i) => i.kind === "Debt" && v(i.value) > 0 && (includeSecured || !isSecured(i)))
    .map((i) => ({ name: i.name, balance: v(i.value), rate: v(i.rate), min: minimumFor(i), paidAt: null }))

  const budget = debts.reduce((s, d) => s + d.min, 0) + (strategy === "minimums" ? 0 : Math.max(0, extra))
  let totalInterest = 0
  const timeline: number[] = []
  let month = 0
  const LIMIT = 600

  while (debts.some((d) => d.balance > 0.005) && month < LIMIT) {
    month++
    timeline.push(debts.reduce((s, d) => s + d.balance, 0))
    for (const d of debts) {
      if (d.balance <= 0) continue
      const interest = (d.balance * d.rate) / 1200
      d.balance += interest
      totalInterest += interest
    }

    let pool = budget
    // Minimums first.
    for (const d of debts) {
      if (d.balance <= 0) continue
      const pay = Math.min(d.min, d.balance)
      d.balance -= pay
      pool -= pay
    }
    if (strategy !== "minimums") {
      const open = debts
        .filter((d) => d.balance > 0)
        .sort((a, b) => (strategy === "avalanche" ? b.rate - a.rate || a.balance - b.balance : a.balance - b.balance))
      for (const d of open) {
        if (pool <= 0) break
        const pay = Math.min(pool, d.balance)
        d.balance -= pay
        pool -= pay
      }
    }
    for (const d of debts) if (d.balance <= 0.005 && d.paidAt === null) d.paidAt = month
  }

  const done = debts.every((d) => d.balance <= 0.005)
  return {
    strategy,
    months: done ? month : null,
    totalInterest,
    order: [...debts]
      .sort((a, b) => (a.paidAt ?? 1e9) - (b.paidAt ?? 1e9))
      .map((d) => ({ name: d.name, month: d.paidAt })),
    timeline,
  }
}

export const money = (n: number, digits = 0) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n)

export const pct = (n: number | null, digits = 0) => (n === null ? "—" : `${(n * 100).toFixed(digits)}%`)

export function duration(months: number | null): string {
  if (months === null) return "50+ years"
  const y = Math.floor(months / 12)
  const m = months % 12
  return [y ? `${y} yr` : "", m ? `${m} mo` : ""].filter(Boolean).join(" ") || "0 mo"
}
