"use client"

import { useState } from "react"
import { api, type Shared } from "./CanvasApp"
import { inputCls } from "./ItemForm"
import { HOUSEHOLD, HOUSEHOLD_KEY, PERSONAL, type Question } from "@/lib/canvas/questions"
import type { Answers } from "@/lib/canvas/types"

function answered(questions: Question[], a: Answers | undefined) {
  if (!a) return 0
  return questions.filter((q) => {
    const v = a[q.id]
    return Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && String(v).trim() !== ""
  }).length
}

function Form({
  title,
  subtitle,
  questions,
  initial,
  onSave,
}: {
  title: string
  subtitle: string
  questions: Question[]
  initial: Answers
  onSave: (a: Answers) => Promise<string | null>
}) {
  const [a, setA] = useState<Answers>(initial)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  const set = (id: string, v: Answers[string]) => setA((prev) => ({ ...prev, [id]: v }))

  return (
    <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-[#5B6B6C]">{subtitle}</p>
      <div className="mt-4 space-y-4">
        {questions.map((q) => {
          const v = a[q.id]
          return (
            <div key={q.id}>
              <p className="text-sm font-medium">{q.label}</p>
              {q.help && <p className="text-xs text-[#7A8889]">{q.help}</p>}
              <div className="mt-1.5">
                {q.type === "select" && (
                  <div className="flex flex-wrap gap-1.5">
                    {q.options!.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => set(q.id, v === o ? null : o)}
                        className={`rounded-full border px-3 py-1.5 text-sm ${
                          v === o ? "border-[#0F3D3E] bg-[#0F3D3E] text-white" : "border-[#D9D5CC]"
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                )}
                {q.type === "multi" && (
                  <div className="flex flex-wrap gap-1.5">
                    {q.options!.map((o) => {
                      const list = Array.isArray(v) ? v : []
                      const on = list.includes(o)
                      return (
                        <button
                          key={o}
                          type="button"
                          onClick={() => set(q.id, on ? list.filter((x) => x !== o) : q.id === "goals" && list.length >= 4 ? list : [...list, o])}
                          className={`rounded-full border px-3 py-1.5 text-sm ${
                            on ? "border-[#0F3D3E] bg-[#0F3D3E] text-white" : "border-[#D9D5CC]"
                          }`}
                        >
                          {on ? "✓ " : ""}
                          {o}
                        </button>
                      )
                    })}
                  </div>
                )}
                {q.type === "text" && (
                  <input className={inputCls} value={String(v ?? "")} onChange={(e) => set(q.id, e.target.value)} />
                )}
                {q.type === "number" && (
                  <input
                    className={inputCls}
                    inputMode="decimal"
                    value={v === null || v === undefined ? "" : String(v)}
                    onChange={(e) => set(q.id, e.target.value === "" ? null : Number(e.target.value.replace(/[^\d.]/g, "")))}
                  />
                )}
                {q.type === "textarea" && (
                  <textarea className={inputCls} rows={3} value={String(v ?? "")} onChange={(e) => set(q.id, e.target.value)} />
                )}
              </div>
            </div>
          )
        })}
      </div>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          const err = await onSave(a)
          setBusy(false)
          setStatus(err ?? "Saved ✓")
        }}
        className="mt-5 w-full rounded-xl bg-[#0F3D3E] py-3 font-medium text-white disabled:opacity-50"
      >
        {busy ? "Saving…" : "Save answers"}
      </button>
      {status && <p className="mt-2 text-center text-sm text-[#5B6B6C]">{status}</p>}
    </section>
  )
}

export default function Goals({ me, members, profiles, setProfiles, go }: Shared) {
  async function save(key: string, answers: Answers) {
    const res = await api("/api/canvas/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, answers }),
    })
    if (!res.ok) return res.error || "Could not save."
    setProfiles({ ...profiles, [key]: answers })
    return null
  }

  const partners = members.filter((m) => m !== me)

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4 text-sm">
        <p className="font-medium">Progress</p>
        <ul className="mt-2 space-y-1 text-[#3C4B4C]">
          {[HOUSEHOLD_KEY, ...members].map((k) => {
            const qs = k === HOUSEHOLD_KEY ? HOUSEHOLD : PERSONAL
            const n = answered(qs, profiles[k])
            return (
              <li key={k} className="flex justify-between">
                <span>{k === HOUSEHOLD_KEY ? "Household goals" : k}</span>
                <span className={n === qs.length ? "text-[#1E7A55]" : "text-[#7A8889]"}>
                  {n}/{qs.length}
                </span>
              </li>
            )
          })}
        </ul>
        {partners.length > 0 && (
          <p className="mt-2 text-xs text-[#7A8889]">
            {partners.join(" and ")} answer{partners.length === 1 ? "s" : ""} their own personal questions when they sign in.
          </p>
        )}
      </section>

      <Form
        title="Our household goals"
        subtitle="Shared by both of you. Either partner can edit."
        questions={HOUSEHOLD}
        initial={profiles[HOUSEHOLD_KEY] ?? {}}
        onSave={(a) => save(HOUSEHOLD_KEY, a)}
      />
      <Form
        title={`About you, ${me}`}
        subtitle="Only you can edit these answers."
        questions={PERSONAL}
        initial={profiles[me] ?? {}}
        onSave={(a) => save(me, a)}
      />
      <button onClick={() => go("plan")} className="w-full rounded-2xl bg-[#C9822B] py-3.5 font-medium text-white">
        Get our action plan →
      </button>
    </div>
  )
}
