"use client"

import { useMemo, useState } from "react"
import { money } from "@/lib/canvas/calc"
import type { Actual } from "@/lib/canvas/types"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const label = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`

// What really came in and went out, month by month (confirmed amounts only),
// next to the monthly averages the rest of the canvas is built on.
export default function ActualsCard({ actuals, owner }: { actuals: Actual[]; owner: string }) {
  const rows = useMemo(() => actuals.filter((a) => owner === "all" || a.owner === owner), [actuals, owner])
  const months = useMemo(() => Array.from(new Set(rows.map((a) => a.month))).sort(), [rows])
  const [open, setOpen] = useState<string | null>(null)
  if (!months.length) return null

  const total = (m: string | null, dir: Actual["direction"]) =>
    rows.filter((a) => (m === null || a.month === m) && a.direction === dir).reduce((s, a) => s + a.amount, 0)
  const shown = open ?? months[months.length - 1]
  const byCat = (dir: Actual["direction"]) =>
    Object.entries(
      rows
        .filter((a) => a.month === shown && a.direction === dir)
        .reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.category]: (acc[a.category] ?? 0) + a.amount }), {}),
    ).sort((x, y) => y[1] - x[1])
  const outTotal = total(shown, "Expense")
  const inAll = total(null, "Income")
  const outAll = total(null, "Expense")

  return (
    <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">Actual money in and out</h2>
        <span className="text-xs text-[#7A8889]">confirmed only</span>
      </div>
      <table className="mt-2 w-full text-sm tabular-nums">
        <thead className="text-left text-xs text-[#7A8889]">
          <tr>
            <th className="py-1 font-normal" />
            <th className="py-1 text-right font-normal">Received</th>
            <th className="py-1 text-right font-normal">Spent</th>
            <th className="py-1 text-right font-normal">Balance</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => {
            const bal = total(m, "Income") - total(m, "Expense")
            return (
              <tr
                key={m}
                onClick={() => setOpen(m)}
                className={`cursor-pointer border-t border-[#EFECE5] ${m === shown ? "bg-[#F6F4EF]" : ""}`}
              >
                <td className="py-2 font-medium">{label(m)}</td>
                <td className="py-2 text-right">{money(total(m, "Income"))}</td>
                <td className="py-2 text-right">{money(total(m, "Expense"))}</td>
                <td className={`py-2 text-right font-semibold ${bal < 0 ? "text-[#B42318]" : "text-[#1E7A55]"}`}>{money(bal)}</td>
              </tr>
            )
          })}
          {months.length > 1 && (
            <tr className="border-t-2 border-[#D9D5CC] font-semibold">
              <td className="py-2">Total</td>
              <td className="py-2 text-right">{money(inAll)}</td>
              <td className="py-2 text-right">{money(outAll)}</td>
              <td className={`py-2 text-right ${inAll - outAll < 0 ? "text-[#B42318]" : "text-[#1E7A55]"}`}>{money(inAll - outAll)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <p className="mt-4 text-xs font-medium uppercase tracking-wide text-[#7A8889]">{label(shown)}: where it went</p>
      <ul className="mt-2 space-y-2">
        {byCat("Expense").map(([cat, amt]) => (
          <li key={cat} className="text-sm">
            <div className="flex justify-between gap-2">
              <span className="truncate">{cat}</span>
              <span className="tabular-nums">{money(amt)}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFECE5]">
              <div className="h-full bg-[#0F3D3E]" style={{ width: `${outTotal ? (amt / outTotal) * 100 : 0}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs font-medium uppercase tracking-wide text-[#7A8889]">{label(shown)}: where it came from</p>
      <ul className="mt-1 divide-y divide-[#EFECE5] text-sm">
        {byCat("Income").map(([cat, amt]) => (
          <li key={cat} className="flex justify-between gap-2 py-1.5">
            <span className="truncate">{cat}</span>
            <span className="tabular-nums">{money(amt)}</span>
          </li>
        ))}
      </ul>
      {months.length > 1 && <p className="mt-2 text-xs text-[#7A8889]">Tap a month to see its breakdown.</p>}
    </section>
  )
}
