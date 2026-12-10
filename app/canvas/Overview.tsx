"use client"

import { useMemo, useState } from "react"
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { duration, filterByOwner, isSecured, money, pct, simulatePayoff, summarize } from "@/lib/canvas/calc"
import { HOUSEHOLD_KEY } from "@/lib/canvas/questions"
import { JOINT } from "@/lib/canvas/types"
import type { Shared } from "./CanvasApp"
import ActualsCard from "./ActualsCard"

const KIND_COLORS: Record<string, string> = {
  Cash: "#2F7D6D",
  Investment: "#3E6FB0",
  Property: "#0F3D3E",
  "Other asset": "#8A9A5B",
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#E7E3DA] bg-white p-4 ${className}`}>{children}</section>
}

function Stat({ label, value, tone, sub }: { label: string; value: string; tone?: "good" | "warn" | "bad"; sub?: string }) {
  const color = tone === "bad" ? "text-[#B42318]" : tone === "warn" ? "text-[#B5651D]" : tone === "good" ? "text-[#1E7A55]" : ""
  return (
    <div className="rounded-2xl border border-[#E7E3DA] bg-white p-3">
      <p className="text-xs text-[#5B6B6C]">{label}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${color}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-[#7A8889]">{sub}</p>}
    </div>
  )
}

export default function Overview({ items, members, profiles, actuals, go }: Shared) {
  const [owner, setOwner] = useState("all")
  const household = profiles[HOUSEHOLD_KEY] ?? {}
  const [extra, setExtra] = useState<number>(Number(household.extra_for_debt) || 200)
  const [withMortgages, setWithMortgages] = useState(false)

  const view = useMemo(() => filterByOwner(items, owner), [items, owner])
  const s = useMemo(() => summarize(view), [view])
  const debts = useMemo(
    () => view.filter((i) => i.kind === "Debt" && (i.value ?? 0) > 0).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0)),
    [view],
  )
  const sims = useMemo(
    () => ({
      minimums: simulatePayoff(view, "minimums", 0, withMortgages),
      avalanche: simulatePayoff(view, "avalanche", extra, withMortgages),
      snowball: simulatePayoff(view, "snowball", extra, withMortgages),
    }),
    [view, extra, withMortgages],
  )
  const chart = useMemo(() => {
    const len = Math.max(sims.minimums.timeline.length, sims.avalanche.timeline.length, sims.snowball.timeline.length)
    const step = Math.max(1, Math.ceil(len / 60))
    const rows: { m: number; Minimums?: number; Avalanche?: number; Snowball?: number }[] = []
    for (let m = 0; m < len; m += step) {
      rows.push({
        m,
        Minimums: sims.minimums.timeline[m] ?? 0,
        Avalanche: sims.avalanche.timeline[m] ?? 0,
        Snowball: sims.snowball.timeline[m] ?? 0,
      })
    }
    return rows
  }, [sims])

  const last = chart.length ? chart[chart.length - 1].m : 0
  const xStep = last <= 24 ? 6 : last <= 72 ? 12 : last <= 180 ? 36 : 60
  const xTicks = Array.from({ length: Math.floor(last / xStep) + 1 }, (_, n) => n * xStep)

  if (items.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-4xl">◎</p>
        <h2 className="mt-2 text-xl font-semibold">Let's build your canvas</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-[#5B6B6C]">
          Upload statements (bank, credit cards, mortgage, loans, investments, pay stubs, invoices) and answer the goals
          questions. The big picture appears here.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button onClick={() => go("add")} className="rounded-xl bg-[#0F3D3E] px-4 py-2.5 text-sm font-medium text-white">
            Upload documents
          </button>
          <button onClick={() => go("goals")} className="rounded-xl border border-[#D9D5CC] px-4 py-2.5 text-sm font-medium">
            Answer questions
          </button>
        </div>
      </Card>
    )
  }

  const owners = ["all", ...members, JOINT]
  const assetsTotal = Object.values(s.byKind).reduce((a, b) => a + b, 0)
  const interestSaved = sims.minimums.totalInterest - sims.avalanche.totalInterest
  const best = sims.avalanche.totalInterest <= sims.snowball.totalInterest ? "avalanche" : "snowball"

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {owners.map((o) => (
          <button
            key={o}
            onClick={() => setOwner(o)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${
              owner === o ? "border-[#0F3D3E] bg-[#0F3D3E] text-white" : "border-[#D9D5CC] bg-white"
            }`}
          >
            {o === "all" ? "Household" : o}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-[#0F3D3E] p-5 text-white">
        <p className="text-sm text-white/70">Net worth</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">{money(s.netWorth)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-white/60">We own</p>
            <p className="font-medium tabular-nums">{money(s.assets)}</p>
          </div>
          <div>
            <p className="text-white/60">We owe</p>
            <p className="font-medium tabular-nums">{money(s.liabilities)}</p>
          </div>
        </div>
        {assetsTotal > 0 && (
          <div className="mt-4">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10">
              {Object.entries(s.byKind).map(([k, val]) => (
                <div key={k} style={{ width: `${(val / assetsTotal) * 100}%`, background: KIND_COLORS[k] === "#0F3D3E" ? "#7FB8A4" : KIND_COLORS[k] }} />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/75">
              {Object.entries(s.byKind).map(([k, val]) => (
                <span key={k}>
                  <span
                    className="mr-1 inline-block h-2 w-2 rounded-full"
                    style={{ background: KIND_COLORS[k] === "#0F3D3E" ? "#7FB8A4" : KIND_COLORS[k] }}
                  />
                  {k} {money(val)}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="Left each month"
          value={money(s.freeCashFlow)}
          tone={s.freeCashFlow < 0 ? "bad" : s.freeCashFlow < s.monthlyIncome * 0.05 ? "warn" : "good"}
          sub={`${money(s.monthlyIncome)} in · ${money(s.monthlyExpenses + s.monthlyDebtPayments)} out`}
        />
        <Stat
          label="Interest on cards & loans / mo"
          value={money(s.consumerInterest)}
          tone={s.consumerInterest > 0.05 * s.monthlyIncome ? "bad" : s.consumerInterest > 0 ? "warn" : "good"}
          sub={`${money(s.consumerDebt)} owed · ${money(s.monthlyInterest)}/mo incl. mortgages`}
        />
        <Stat
          label="Emergency cushion"
          value={s.emergencyMonths === null ? "—" : `${s.emergencyMonths.toFixed(1)} mo`}
          tone={s.emergencyMonths === null ? undefined : s.emergencyMonths < 1 ? "bad" : s.emergencyMonths < 3 ? "warn" : "good"}
          sub="cash ÷ monthly spending"
        />
        <Stat
          label="Debt payments ÷ income"
          value={pct(s.debtToIncome)}
          tone={s.debtToIncome === null ? undefined : s.debtToIncome > 0.4 ? "bad" : s.debtToIncome > 0.3 ? "warn" : "good"}
          sub={`${money(s.monthlyDebtPayments)} / month`}
        />
        {s.highInterestDebt > 0 && <Stat label="High-interest debt (8%+)" value={money(s.highInterestDebt)} tone="bad" />}
        {s.receivables > 0 && <Stat label="Invoices owed to us" value={money(s.receivables)} tone="good" />}
      </div>

      <ActualsCard actuals={actuals} owner={owner} />

      {s.properties.length > 0 && (
        <Card>
          <h2 className="font-semibold">Properties</h2>
          <div className="mt-3 space-y-3">
            {s.properties.map((p) => (
              <div key={p.name}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span className="tabular-nums">equity {money(p.equity)}</span>
                </div>
                <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-[#E7E3DA]">
                  <div className="bg-[#0F3D3E]" style={{ width: `${p.value ? Math.max(0, Math.min(100, (p.equity / p.value) * 100)) : 0}%` }} />
                </div>
                <p className="mt-1 text-xs text-[#7A8889]">
                  worth {money(p.value)} · owed {money(p.owed)} · loan-to-value {pct(p.ltv)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {debts.length > 0 && (
        <Card>
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Debts, most expensive first</h2>
            <span className="text-xs text-[#7A8889]">{debts.length}</span>
          </div>
          <ul className="mt-2 divide-y divide-[#EFECE5]">
            {debts.map((d) => {
              const r = d.rate ?? 0
              return (
                <li key={d.id ?? d.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{d.name}</p>
                    <p className="text-xs text-[#7A8889]">
                      {d.owner} · {d.monthly ? `${money(d.monthly)}/mo` : "payment ?"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums">{money(d.value ?? 0)}</p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                        d.rate == null
                          ? "bg-[#EFECE5] text-[#5B6B6C]"
                          : r >= 15
                            ? "bg-[#FDECEA] text-[#B42318]"
                            : r >= 8
                              ? "bg-[#FDF1E3] text-[#B5651D]"
                              : "bg-[#E6F3EE] text-[#1E7A55]"
                      }`}
                    >
                      {d.rate == null ? "rate ?" : `${r}%`}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      {debts.length > 0 && (
        <Card>
          <h2 className="font-semibold">Debt-free simulator</h2>
          <p className="mt-1 text-sm text-[#5B6B6C]">Extra put on debt every month, on top of the minimums.</p>
          {debts.some(isSecured) && (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={withMortgages}
                onChange={(e) => setWithMortgages(e.target.checked)}
                className="h-4 w-4 accent-[#0F3D3E]"
              />
              Include mortgages
            </label>
          )}
          <div className="mt-3 flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={3000}
              step={50}
              value={extra}
              onChange={(e) => setExtra(Number(e.target.value))}
              className="w-full accent-[#0F3D3E]"
            />
            <span className="w-20 text-right font-semibold tabular-nums">{money(extra)}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
            {(
              [
                ["Minimums only", sims.minimums, "#9AA5A6"],
                ["Avalanche", sims.avalanche, "#0F3D3E"],
                ["Snowball", sims.snowball, "#C9822B"],
              ] as const
            ).map(([label, r, color]) => (
              <div key={label} className="rounded-xl bg-[#F6F4EF] p-2">
                <p className="text-xs font-medium" style={{ color }}>
                  {label}
                </p>
                <p className="mt-1 font-semibold">{duration(r.months)}</p>
                <p className="text-xs text-[#7A8889]">{money(r.totalInterest)} interest</p>
              </div>
            ))}
          </div>
          {chart.length > 1 && (
            <div className="mt-4 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                  <XAxis
                    dataKey="m"
                    type="number"
                    domain={[0, "dataMax"]}
                    ticks={xTicks}
                    tickFormatter={(m) => (xStep < 12 ? `${m}m` : `${m / 12}y`)}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis tickFormatter={(n) => `${Math.round(n / 1000)}k`} tick={{ fontSize: 11 }} width={36} />
                  <Tooltip formatter={(n: number) => money(n)} labelFormatter={(m) => `Month ${m}`} />
                  <Line isAnimationActive={false} dataKey="Minimums" stroke="#9AA5A6" dot={false} strokeWidth={2} />
                  <Line isAnimationActive={false} dataKey="Avalanche" stroke="#0F3D3E" dot={false} strokeWidth={2} />
                  <Line isAnimationActive={false} dataKey="Snowball" stroke="#C9822B" dot={false} strokeWidth={2} strokeDasharray="4 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 text-sm">
            {interestSaved > 1 ? (
              <>
                Adding <b>{money(extra)}</b>/month saves about <b>{money(interestSaved)}</b> in interest versus minimums.{" "}
                {best === "avalanche" ? "Avalanche (highest rate first) costs least." : "Snowball (smallest balance first) costs least here."}
              </>
            ) : (
              "Move the slider to see how much faster you could be debt-free."
            )}
          </p>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-[#5B6B6C]">Payoff order (avalanche)</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {sims.avalanche.order.map((o) => (
                <li key={o.name}>
                  {o.name} — {o.month === null ? "not within 50 years" : `month ${o.month}`}
                </li>
              ))}
            </ol>
          </details>
        </Card>
      )}

      {owner === "all" && s.byOwner.length > 1 && (
        <Card>
          <h2 className="font-semibold">Who holds what</h2>
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-xs text-[#7A8889]">
              <tr>
                <th className="py-1 font-normal" />
                <th className="py-1 text-right font-normal">Own</th>
                <th className="py-1 text-right font-normal">Owe</th>
                <th className="py-1 text-right font-normal">Income/mo</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {s.byOwner.map((o) => (
                <tr key={o.owner} className="border-t border-[#EFECE5]">
                  <td className="py-2 font-medium">{o.owner}</td>
                  <td className="py-2 text-right">{money(o.assets)}</td>
                  <td className="py-2 text-right">{money(o.liabilities)}</td>
                  <td className="py-2 text-right">{money(o.income)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <button onClick={() => go("plan")} className="w-full rounded-2xl bg-[#C9822B] py-3.5 font-medium text-white">
        Get our action plan →
      </button>
    </div>
  )
}
