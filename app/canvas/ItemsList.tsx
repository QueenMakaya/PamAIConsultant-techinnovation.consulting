"use client"

import { useState } from "react"
import { api, type Shared } from "./CanvasApp"
import { ItemFields } from "./ItemForm"
import { money } from "@/lib/canvas/calc"
import { KINDS, type Item } from "@/lib/canvas/types"

export default function ItemsList({ items, members, setItems, go }: Shared) {
  const [editing, setEditing] = useState<Item | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [q, setQ] = useState("")

  const shown = items.filter((i) =>
    q ? `${i.name} ${i.owner} ${i.category} ${i.institution}`.toLowerCase().includes(q.toLowerCase()) : true,
  )

  async function saveEdit() {
    if (!editing?.id) return
    setBusy(true)
    const { updatedBy: _b, updated: _u, ...rest } = editing
    const res = await api<{ items: Item[] }>("/api/canvas/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [rest] }),
    })
    setBusy(false)
    if (!res.ok) return setError(res.error || "Could not save.")
    setItems(items.map((i) => (i.id === editing.id ? res.items[0] : i)))
    setEditing(null)
  }

  async function remove() {
    if (!editing?.id || !confirm(`Delete "${editing.name}"?`)) return
    setBusy(true)
    const res = await api(`/api/canvas/items?id=${editing.id}`, { method: "DELETE" })
    setBusy(false)
    if (!res.ok) return setError(res.error || "Could not delete.")
    setItems(items.filter((i) => i.id !== editing.id))
    setEditing(null)
  }

  if (!items.length) {
    return (
      <p className="rounded-2xl bg-white p-6 text-center text-sm text-[#5B6B6C]">
        Nothing yet.{" "}
        <button className="font-medium text-[#0F3D3E] underline" onClick={() => go("add")}>
          Add your first items
        </button>
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <input
        className="w-full rounded-xl border border-[#D9D5CC] bg-white px-3 py-2.5"
        placeholder="Search…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {KINDS.map((kind) => {
        const group = shown.filter((i) => i.kind === kind)
        if (!group.length) return null
        const total = group.reduce((s, i) => s + (kind === "Income" || kind === "Expense" ? (i.monthly ?? 0) : (i.value ?? 0)), 0)
        return (
          <section key={kind} className="rounded-2xl border border-[#E7E3DA] bg-white">
            <div className="flex justify-between border-b border-[#EFECE5] px-4 py-2.5">
              <h2 className="font-semibold">{kind}</h2>
              <span className="text-sm tabular-nums text-[#5B6B6C]">
                {money(total)}
                {kind === "Income" || kind === "Expense" ? "/mo" : ""}
              </span>
            </div>
            <ul className="divide-y divide-[#EFECE5]">
              {group.map((i) => (
                <li key={i.id}>
                  <button onClick={() => { setError(""); setEditing(i) }} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{i.name}</p>
                      <p className="truncate text-xs text-[#7A8889]">
                        {[i.owner, i.accountType || i.category, i.institution, i.updated && `updated ${i.updated}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      {i.value != null && <p>{money(i.value)}</p>}
                      {i.monthly != null && <p className="text-xs text-[#5B6B6C]">{money(i.monthly)}/mo</p>}
                      {i.rate != null && <p className="text-xs text-[#5B6B6C]">{i.rate}%</p>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {editing && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 sm:items-center" onClick={() => setEditing(null)}>
          <div
            className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-[#F6F4EF] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-lg sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Edit item</h2>
              <button onClick={() => setEditing(null)} className="text-2xl leading-none text-[#7A8889]">
                ×
              </button>
            </div>
            <ItemFields key={editing.id} item={editing} members={members} onChange={setEditing} />
            {editing.source && <p className="mt-2 text-xs text-[#7A8889]">Source: {editing.source}{editing.updatedBy ? ` · last edit by ${editing.updatedBy}` : ""}</p>}
            {error && <p className="mt-2 text-sm text-[#B42318]">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button onClick={saveEdit} disabled={busy} className="flex-1 rounded-xl bg-[#0F3D3E] py-3 font-medium text-white disabled:opacity-50">
                Save
              </button>
              <button onClick={remove} disabled={busy} className="rounded-xl border border-[#E9B8B2] px-4 text-sm text-[#B42318]">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
