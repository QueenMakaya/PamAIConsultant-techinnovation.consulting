"use client"

import { KINDS, JOINT, type Item, type Kind } from "@/lib/canvas/types"

export const KIND_HELP: Record<Kind, { value?: string; monthly?: string; rate?: string }> = {
  Cash: { value: "Balance" },
  Investment: { value: "Market value", monthly: "Monthly contribution", rate: "Expected return %" },
  Property: { value: "Market value" },
  "Other asset": { value: "Value" },
  Debt: { value: "Balance owed", monthly: "Monthly payment", rate: "Interest rate %" },
  Income: { monthly: "Net per month" },
  Expense: { monthly: "Per month" },
  Invoice: { value: "Amount due" },
}

export const inputCls =
  "w-full rounded-xl border border-[#D9D5CC] bg-white px-3 py-2.5 text-base outline-none focus:border-[#0F3D3E]"

function numOrNull(s: string): number | null {
  if (s.trim() === "") return null
  const n = Number(s.replace(/[\s$,]/g, "").replace(/(\d),(\d{2})$/, "$1.$2"))
  return Number.isFinite(n) ? n : null
}

export function ItemFields({
  item,
  members,
  onChange,
  compact = false,
}: {
  item: Item
  members: string[]
  onChange: (next: Item) => void
  compact?: boolean
}) {
  const help = KIND_HELP[item.kind] ?? {}
  const set = (patch: Partial<Item>) => onChange({ ...item, ...patch })
  return (
    <div className="grid grid-cols-2 gap-2">
      <label className="col-span-2">
        <span className="text-xs text-[#5B6B6C]">Name</span>
        <input className={inputCls} value={item.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label>
        <span className="text-xs text-[#5B6B6C]">Type</span>
        <select className={inputCls} value={item.kind} onChange={(e) => set({ kind: e.target.value as Kind })}>
          {KINDS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="text-xs text-[#5B6B6C]">Belongs to</span>
        <select className={inputCls} value={item.owner} onChange={(e) => set({ owner: e.target.value })}>
          {[...members, JOINT].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {help.value && (
        <label>
          <span className="text-xs text-[#5B6B6C]">{help.value}</span>
          <input
            className={inputCls}
            inputMode="decimal"
            defaultValue={item.value ?? ""}
            onBlur={(e) => set({ value: numOrNull(e.target.value) })}
          />
        </label>
      )}
      {help.monthly && (
        <label>
          <span className="text-xs text-[#5B6B6C]">{help.monthly}</span>
          <input
            className={inputCls}
            inputMode="decimal"
            defaultValue={item.monthly ?? ""}
            onBlur={(e) => set({ monthly: numOrNull(e.target.value) })}
          />
        </label>
      )}
      {help.rate && (
        <label>
          <span className="text-xs text-[#5B6B6C]">{help.rate}</span>
          <input
            className={inputCls}
            inputMode="decimal"
            defaultValue={item.rate ?? ""}
            onBlur={(e) => set({ rate: numOrNull(e.target.value) })}
          />
        </label>
      )}
      {!compact && (
        <>
          <label>
            <span className="text-xs text-[#5B6B6C]">Category</span>
            <input className={inputCls} value={item.category ?? ""} onChange={(e) => set({ category: e.target.value })} />
          </label>
          <label>
            <span className="text-xs text-[#5B6B6C]">Institution</span>
            <input className={inputCls} value={item.institution ?? ""} onChange={(e) => set({ institution: e.target.value })} />
          </label>
          {(item.kind === "Investment" || item.kind === "Debt") && (
            <label>
              <span className="text-xs text-[#5B6B6C]">Account type</span>
              <input
                className={inputCls}
                placeholder={item.kind === "Debt" ? "credit card, mortgage…" : "TFSA, RRSP, FHSA…"}
                value={item.accountType ?? ""}
                onChange={(e) => set({ accountType: e.target.value })}
              />
            </label>
          )}
          {item.kind === "Debt" && (
            <label>
              <span className="text-xs text-[#5B6B6C]">Secured on (property)</span>
              <input className={inputCls} value={item.linkedTo ?? ""} onChange={(e) => set({ linkedTo: e.target.value })} />
            </label>
          )}
          {(item.kind === "Invoice" || item.kind === "Debt") && (
            <label>
              <span className="text-xs text-[#5B6B6C]">{item.kind === "Invoice" ? "Due date" : "Maturity / renewal"}</span>
              <input
                type="date"
                className={inputCls}
                value={item.dueDate ?? ""}
                onChange={(e) => set({ dueDate: e.target.value || null })}
              />
            </label>
          )}
          <label className="col-span-2">
            <span className="text-xs text-[#5B6B6C]">Notes</span>
            <textarea className={inputCls} rows={2} value={item.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} />
          </label>
        </>
      )}
    </div>
  )
}
