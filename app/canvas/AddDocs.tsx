"use client"

import { useRef, useState } from "react"
import { api, type Shared } from "./CanvasApp"
import { ItemFields } from "./ItemForm"
import { money } from "@/lib/canvas/calc"
import type { Item } from "@/lib/canvas/types"

type Draft = Item & { include: boolean; matchesExisting?: string | null; key: string }
type Job = { name: string; status: "reading" | "done" | "error"; message?: string; summary?: string; followUps?: string[] }

const CHECKLIST = [
  "Pay stubs (last 2) or business income summary",
  "Bank statements — chequing & savings (last 3 months)",
  "Credit card statements",
  "Lines of credit & personal / car loans",
  "Mortgage statements or renewal letters",
  "Municipal assessment (évaluation foncière) for each property",
  "Investment statements: TFSA/CELI, RRSP/REER, FHSA/CELIAPP, RESP/REEE, pension",
  "Crypto exports (e.g. Coinbase CSV)",
  "Unpaid invoices (business)",
  "CRA / Revenu Québec notices of assessment or balances owing",
]

// Phone photos are often over the 4 MB upload limit: shrink them first.
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 1.5 * 1024 * 1024) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85))
    return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file
  } catch {
    return file
  }
}

function blank(me: string): Item {
  return { name: "", kind: "Debt", owner: me, value: null, monthly: null, rate: null }
}

export default function AddDocs({ me, members, items, setItems, go }: Shared) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [hint, setHint] = useState("")
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState("")
  const [manual, setManual] = useState<Item>(blank(me))
  const [manualKey, setManualKey] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFiles(list: FileList | null) {
    if (!list?.length) return
    setNotice("")
    const files = Array.from(list)
    setJobs((j) => [...files.map((f) => ({ name: f.name, status: "reading" as const })), ...j])
    // One at a time keeps each request small and the review list in order.
    for (const original of files) {
      const file = await shrinkImage(original)
      const form = new FormData()
      form.append("file", file)
      if (hint) form.append("hint", hint)
      type Extract = { summary?: string; followUps?: string[]; items?: (Item & { matchesExisting?: string | null })[] }
      let res: Extract & { ok: boolean; error?: string }
      try {
        res = await api<Extract>("/api/canvas/extract", { method: "POST", body: form })
      } catch {
        res = { ok: false, error: "Network error" }
      }
      setJobs((all) =>
        all.map((j) =>
          j.name === original.name && j.status === "reading"
            ? res.ok
              ? {
                  ...j,
                  status: "done",
                  summary: String(res.summary ?? ""),
                  followUps: res.followUps ?? [],
                  message: `${res.items?.length ?? 0} item(s) found`,
                }
              : { ...j, status: "error", message: res.error }
            : j,
        ),
      )
      if (res.ok) {
        const found = (res.items ?? []).map((it, n) => {
          const match = it.matchesExisting ? items.find((x) => x.name === it.matchesExisting) : undefined
          return {
            ...it,
            owner: [...members, "Joint"].includes(it.owner) ? it.owner : me,
            source: original.name,
            id: match?.id,
            include: true,
            key: `${original.name}-${n}-${Date.now()}`,
          }
        })
        setDrafts((d) => [...d, ...found])
      }
    }
    if (fileRef.current) fileRef.current.value = ""
  }

  async function save(list: Item[]) {
    setSaving(true)
    // Send only the item fields the API accepts.
    const payload = list.map((i) => {
      const { include: _i, key: _k, matchesExisting: _m, updatedBy: _b, updated: _u, ...rest } = i as Draft
      return rest
    })
    const res = await api<{ items: Item[] }>("/api/canvas/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: payload }),
    })
    setSaving(false)
    if (!res.ok) {
      setNotice(res.error || "Could not save.")
      return false
    }
    const byId = new Map(res.items.map((i) => [i.id, i]))
    setItems([...items.map((i) => byId.get(i.id) ?? i), ...res.items.filter((i) => !items.some((x) => x.id === i.id))])
    setNotice(`Saved ${res.items.length} item(s) to the canvas.`)
    return true
  }

  async function saveDrafts() {
    const chosen = drafts.filter((d) => d.include && d.name.trim())
    if (!chosen.length) return
    if (await save(chosen)) setDrafts([])
  }

  async function saveManual() {
    if (!manual.name.trim()) return
    if (await save([{ ...manual, source: "Manual" }])) {
      setManual(blank(me))
      setManualKey((k) => k + 1)
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
        <h2 className="font-semibold">Upload documents</h2>
        <p className="mt-1 text-sm text-[#5B6B6C]">
          PDF statements, photos of paper documents, or CSV exports. Claude reads them and proposes items; you check before
          anything is saved. The documents themselves are not stored.
        </p>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="application/pdf,image/*,.csv,text/csv,text/plain"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        <input
          className="mt-3 w-full rounded-xl border border-[#D9D5CC] px-3 py-2 text-sm"
          placeholder="Optional note, e.g. 'this is William's card' or 'joint mortgage'"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
        />
        <button
          onClick={() => fileRef.current?.click()}
          className="mt-3 w-full rounded-xl border-2 border-dashed border-[#0F3D3E]/40 bg-[#F6F4EF] py-6 font-medium text-[#0F3D3E]"
        >
          ＋ Choose files or take a photo
        </button>
        {jobs.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {jobs.map((j, n) => (
              <li key={`${j.name}-${n}`} className="rounded-xl bg-[#F6F4EF] p-3">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-medium">{j.name}</span>
                  <span
                    className={
                      j.status === "error" ? "text-[#B42318]" : j.status === "done" ? "text-[#1E7A55]" : "text-[#7A8889]"
                    }
                  >
                    {j.status === "reading" ? "Reading…" : j.message}
                  </span>
                </div>
                {j.summary && <p className="mt-1 text-[#5B6B6C]">{j.summary}</p>}
                {!!j.followUps?.length && (
                  <ul className="mt-1 list-disc pl-5 text-[#B5651D]">
                    {j.followUps.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {drafts.length > 0 && (
        <section className="rounded-2xl border-2 border-[#0F3D3E] bg-white p-4">
          <h2 className="font-semibold">Check before saving ({drafts.filter((d) => d.include).length})</h2>
          <p className="mt-1 text-sm text-[#5B6B6C]">Fix anything wrong, untick what you don't want.</p>
          <div className="mt-3 space-y-3">
            {drafts.map((d) => (
              <div key={d.key} className={`rounded-xl border p-3 ${d.include ? "border-[#D9D5CC]" : "border-dashed border-[#D9D5CC] opacity-50"}`}>
                <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={d.include}
                      onChange={(e) => setDrafts((all) => all.map((x) => (x.key === d.key ? { ...x, include: e.target.checked } : x)))}
                      className="h-4 w-4 accent-[#0F3D3E]"
                    />
                    {d.id ? "Update existing item" : "New item"}
                  </label>
                  {d.id && (
                    <button
                      className="text-xs text-[#5B6B6C] underline"
                      onClick={() => setDrafts((all) => all.map((x) => (x.key === d.key ? { ...x, id: undefined } : x)))}
                    >
                      add as new instead
                    </button>
                  )}
                </div>
                <ItemFields
                  item={d}
                  members={members}
                  compact
                  onChange={(next) => setDrafts((all) => all.map((x) => (x.key === d.key ? { ...x, ...next } : x)))}
                />
                {d.notes && <p className="mt-2 text-xs text-[#7A8889]">{d.notes}</p>}
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={saveDrafts}
              disabled={saving}
              className="flex-1 rounded-xl bg-[#0F3D3E] py-3 font-medium text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save to canvas"}
            </button>
            <button onClick={() => setDrafts([])} className="rounded-xl border border-[#D9D5CC] px-4 text-sm">
              Discard
            </button>
          </div>
        </section>
      )}

      {notice && (
        <p className="rounded-xl bg-[#E6F3EE] p-3 text-sm text-[#1E7A55]">
          {notice}{" "}
          <button className="underline" onClick={() => go("overview")}>
            See the canvas
          </button>
        </p>
      )}

      <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
        <h2 className="font-semibold">Add by hand</h2>
        <p className="mt-1 text-sm text-[#5B6B6C]">For things without a document: a house value, a loan from family, cash…</p>
        <div className="mt-3" key={manualKey}>
          <ItemFields item={manual} members={members} onChange={setManual} />
        </div>
        <button
          onClick={saveManual}
          disabled={saving || !manual.name.trim()}
          className="mt-3 w-full rounded-xl bg-[#0F3D3E] py-3 font-medium text-white disabled:opacity-40"
        >
          Add {manual.value ? money(manual.value) : ""} {manual.kind.toLowerCase()}
        </button>
      </section>

      <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
        <h2 className="font-semibold">What to gather</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-[#3C4B4C]">
          {CHECKLIST.map((c) => (
            <li key={c} className="flex gap-2">
              <span className="text-[#0F3D3E]">▢</span>
              {c}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
