"use client"

import { useEffect, useRef, useState } from "react"
import { api, type Shared } from "./CanvasApp"
import { ItemFields } from "./ItemForm"
import { money } from "@/lib/canvas/calc"
import { DOC_TYPES, JOINT, type DocLog, type DocType, type Item } from "@/lib/canvas/types"

type Draft = Item & { include: boolean; matchesExisting?: string | null; key: string }
type Job = { name: string; tag?: string; status: "reading" | "done" | "error"; message?: string; summary?: string; followUps?: string[] }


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

// Vercel refuses request bodies over 4.5 MB by dropping the connection, which
// the phone reports as a network error. Big PDFs are split into page ranges
// that each stay well under the limit and are read one after the other.
const PART_BYTES = 3.2 * 1024 * 1024

async function splitPdf(file: File): Promise<File[]> {
  if (file.type !== "application/pdf" || file.size <= PART_BYTES) return [file]
  const { PDFDocument } = await import("pdf-lib")
  const source = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })
  const pages = source.getPageCount()
  const parts: File[] = []
  let perPart = Math.max(1, Math.floor(pages / Math.ceil(file.size / PART_BYTES)))
  let start = 0
  while (start < pages) {
    const end = Math.min(pages, start + perPart)
    const doc = await PDFDocument.create()
    const copied = await doc.copyPages(source, Array.from({ length: end - start }, (_, n) => start + n))
    copied.forEach((pg) => doc.addPage(pg))
    const bytes = await doc.save()
    if (bytes.byteLength > PART_BYTES && end - start > 1) {
      perPart = Math.max(1, Math.floor((end - start) / 2))
      continue // retry this range with fewer pages
    }
    if (bytes.byteLength > 4.3 * 1024 * 1024) {
      throw new Error(`Page ${start + 1} alone is over 4 MB. Take a photo or screenshot of it instead.`)
    }
    const label = `${file.name.replace(/\.pdf$/i, "")} (pages ${start + 1}-${end}).pdf`
    parts.push(new File([bytes as Uint8Array<ArrayBuffer>], label, { type: "application/pdf" }))
    start = end
  }
  return parts
}

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`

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
  const [docType, setDocType] = useState<DocType | "">("")
  const [docDesc, setDocDesc] = useState("")
  const [belongsTo, setBelongsTo] = useState(me)
  const [documents, setDocuments] = useState<DocLog[]>([])

  useEffect(() => {
    api<{ documents: DocLog[] }>("/api/canvas/documents")
      .then((r) => r.ok && setDocuments(r.documents))
      .catch(() => {})
  }, [])

  const ready = docType !== "" && (docType !== "Other" || docDesc.trim().length >= 3)

  async function logDoc(doc: DocLog) {
    const r = await api<{ document: DocLog }>("/api/canvas/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(doc),
    }).catch(() => null)
    if (r?.ok) setDocuments((d) => [r.document, ...d])
  }

  async function handleFiles(list: FileList | null) {
    if (!list?.length || !ready || !docType) return
    setNotice("")
    // Captured now, so changing the picker mid-upload doesn't relabel these files.
    const tag = { type: docType, description: docDesc.trim(), belongsTo }
    const files = Array.from(list)
    setJobs((j) => [...files.map((f) => ({ name: f.name, tag: tag.description || tag.type, status: "reading" as const })), ...j])
    // One at a time keeps each request small and the review list in order.
    for (const original of files) {
      const update = (patch: Partial<Job>) =>
        setJobs((all) => all.map((j) => (j.name === original.name && j.status === "reading" ? { ...j, ...patch } : j)))

      let parts: File[]
      try {
        parts = await splitPdf(await shrinkImage(original))
      } catch (e) {
        update({ status: "error", message: (e as Error).message || "Could not open this PDF." })
        await logDoc({ file: original.name, ...tag, itemsFound: 0, summary: "", status: "Failed" })
        continue
      }
      if (parts.length === 1 && parts[0].size > 4.3 * 1024 * 1024) {
        update({ status: "error", message: `File is ${mb(parts[0].size)}; the limit is 4 MB. Take a photo of the key page instead.` })
        await logDoc({ file: original.name, ...tag, itemsFound: 0, summary: "", status: "Failed" })
        continue
      }

      const summaries: string[] = []
      const followUps: string[] = []
      let found = 0
      let failed = ""
      for (const [n, part] of parts.entries()) {
        if (parts.length > 1) update({ message: `Reading part ${n + 1} of ${parts.length}…` })
        const form = new FormData()
        form.append("file", part)
        form.append("docType", tag.type)
        form.append("belongsTo", tag.belongsTo)
        if (tag.description) form.append("docDescription", tag.description)
        const partNote = parts.length > 1 ? `This is part ${n + 1} of ${parts.length} of "${original.name}" (${part.name}).` : ""
        const note = [hint, partNote].filter(Boolean).join(" ")
        if (note) form.append("hint", note)
        type Extract = { summary?: string; followUps?: string[]; items?: (Item & { matchesExisting?: string | null })[] }
        let res: Extract & { ok: boolean; error?: string }
        try {
          res = await api<Extract>("/api/canvas/extract", { method: "POST", body: form })
        } catch {
          res = {
            ok: false,
            error: `Upload interrupted (${mb(part.size)}). Keep the app open while it reads, then try again.`,
          }
        }
        if (!res.ok) {
          failed = res.error || "Could not read this file."
          break
        }
        if (res.summary) summaries.push(res.summary)
        followUps.push(...(res.followUps ?? []))
        const drafts = (res.items ?? []).map((it, k) => {
          const match = it.matchesExisting ? items.find((x) => x.name === it.matchesExisting) : undefined
          return {
            ...it,
            owner: [...members, JOINT].includes(it.owner) ? it.owner : tag.belongsTo,
            source: original.name,
            id: match?.id,
            include: true,
            key: `${original.name}-${n}-${k}-${Date.now()}`,
          }
        })
        found += drafts.length
        // The same account can appear in several parts: keep the first one.
        setDrafts((d) => [...d, ...drafts.filter((x) => !d.some((y) => y.name === x.name && y.kind === x.kind))])
      }
      await logDoc({
        file: original.name,
        ...tag,
        itemsFound: found,
        summary: summaries.join(" "),
        status: failed ? "Failed" : "Read",
      })
      update(
        failed
          ? { status: "error", message: failed, summary: summaries.join(" ") }
          : { status: "done", message: `${found} item(s) found`, summary: summaries.join(" "), followUps },
      )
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
        <p className="mt-4 text-sm font-medium">1. What is it?</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {DOC_TYPES.map((d) => (
            <button
              key={d.type}
              type="button"
              onClick={() => setDocType(d.type)}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                docType === d.type ? "border-[#0F3D3E] bg-[#0F3D3E] text-white" : "border-[#D9D5CC]"
              }`}
            >
              {d.type}
            </button>
          ))}
        </div>
        {docType !== "" && (
          <input
            className="mt-2 w-full rounded-xl border border-[#D9D5CC] px-3 py-2.5 text-sm"
            placeholder={
              docType === "Other"
                ? "Required: what is it exactly? e.g. 'car insurance renewal'"
                : "Optional detail, e.g. 'Desjardins Visa' or 'TFSA Wealthsimple'"
            }
            value={docDesc}
            onChange={(e) => setDocDesc(e.target.value)}
          />
        )}
        <p className="mt-4 text-sm font-medium">2. Whose is it?</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {[...members, JOINT].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setBelongsTo(m)}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                belongsTo === m ? "border-[#0F3D3E] bg-[#0F3D3E] text-white" : "border-[#D9D5CC]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <input
          className="mt-3 w-full rounded-xl border border-[#D9D5CC] px-3 py-2 text-sm"
          placeholder="Optional note for Claude, e.g. 'balance includes a 0% promo'"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
        />
        <p className="mt-4 text-sm font-medium">3. Add the file</p>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={!ready}
          className="mt-1.5 w-full rounded-xl border-2 border-dashed border-[#0F3D3E]/40 bg-[#F6F4EF] py-6 font-medium text-[#0F3D3E] disabled:opacity-40"
        >
          {ready ? `＋ Choose ${docDesc.trim() || docType} file(s) or take a photo` : "Pick what it is first"}
        </button>
        {jobs.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {jobs.map((j, n) => (
              <li key={`${j.name}-${n}`} className="rounded-xl bg-[#F6F4EF] p-3">
                <div className="flex justify-between gap-2">
                  <span className="min-w-0 truncate font-medium">
                    {j.tag && <span className="mr-1.5 rounded-full bg-[#E3ECEA] px-2 py-0.5 text-xs text-[#0F3D3E]">{j.tag}</span>}
                    {j.name}
                  </span>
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
        <p className="mt-1 text-xs text-[#7A8889]">Ticks itself as you upload each type.</p>
        <ul className="mt-2 space-y-2 text-sm">
          {DOC_TYPES.filter((d) => d.gather).map((d) => {
            const done = documents.filter((x) => x.type === d.type && x.status === "Read")
            const who = Array.from(new Set(done.map((x) => x.belongsTo)))
            return (
              <li key={d.type} className="flex gap-2">
                <span className={done.length ? "text-[#1E7A55]" : "text-[#9AA5A6]"}>{done.length ? "☑" : "▢"}</span>
                <span className={done.length ? "text-[#5B6B6C]" : "text-[#3C4B4C]"}>
                  {d.gather}
                  {done.length > 0 && (
                    <span className="block text-xs text-[#1E7A55]">
                      {done.length} uploaded · {who.join(", ")} · last {done[0].uploaded}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {documents.length > 0 && (
        <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
          <h2 className="font-semibold">Uploaded documents ({documents.length})</h2>
          <ul className="mt-2 divide-y divide-[#EFECE5] text-sm">
            {documents.slice(0, 30).map((d) => (
              <li key={d.id} className="py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="mr-1.5 rounded-full bg-[#E3ECEA] px-2 py-0.5 text-xs text-[#0F3D3E]">{d.type}</span>
                    <span className="break-all">{d.description || d.file}</span>
                  </span>
                  <span className={`shrink-0 text-xs ${d.status === "Failed" ? "text-[#B42318]" : "text-[#7A8889]"}`}>
                    {d.status === "Failed" ? "failed" : `${d.itemsFound} item(s)`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#7A8889]">
                  {d.belongsTo} · uploaded by {d.uploadedBy} · {d.uploaded}
                  {d.description ? ` · ${d.file}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
