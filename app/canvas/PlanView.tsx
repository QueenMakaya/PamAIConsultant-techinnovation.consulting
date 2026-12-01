"use client"

import { useEffect, useState } from "react"
import ReactMarkdown from "react-markdown"
import { api, type Shared } from "./CanvasApp"
import type { Plan } from "@/lib/canvas/types"

const STEPS = [
  "Reading the canvas…",
  "Running the debt scenarios…",
  "Weighing your goals…",
  "Writing the plan…",
  "Almost there…",
]

export default function PlanView({ items, plans, setPlans, go }: Shared) {
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(0)
  const [error, setError] = useState("")
  const [openId, setOpenId] = useState<string | null>(plans[0]?.id ?? null)

  useEffect(() => {
    if (!busy) return
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 12000)
    return () => clearInterval(t)
  }, [busy])

  async function generate() {
    setBusy(true)
    setStep(0)
    setError("")
    try {
      const res = await api<{ plan: Plan }>("/api/canvas/plan", { method: "POST" })
      if (!res.ok) setError(res.error || "Could not create the plan.")
      else {
        setPlans([res.plan, ...plans])
        setOpenId(res.plan.id)
      }
    } catch {
      setError("Network error. Try again.")
    }
    setBusy(false)
  }

  const open = plans.find((p) => p.id === openId) ?? plans[0]

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-[#0F3D3E] p-5 text-white">
        <h2 className="text-lg font-semibold">Your action plan</h2>
        <p className="mt-1 text-sm text-white/75">
          Built from everything on the canvas and your answers to the goals questions. Regenerate it whenever you add
          documents or your situation changes.
        </p>
        <button
          onClick={generate}
          disabled={busy || items.length === 0}
          className="mt-4 w-full rounded-xl bg-[#C9822B] py-3 font-medium text-white disabled:opacity-60"
        >
          {busy ? STEPS[step] : plans.length ? "Refresh the plan" : "Create our plan"}
        </button>
        {items.length === 0 && (
          <p className="mt-2 text-sm text-white/75">
            Add items first.{" "}
            <button onClick={() => go("add")} className="underline">
              Upload documents
            </button>
          </p>
        )}
        {busy && <p className="mt-2 text-xs text-white/60">This takes 1–3 minutes. Keep this screen open.</p>}
        {error && <p className="mt-2 text-sm text-[#FFD7CF]">{error}</p>}
      </section>

      {open && (
        <article className="rounded-2xl border border-[#E7E3DA] bg-white p-5">
          <p className="mb-3 text-xs text-[#7A8889]">
            {open.title} · requested by {open.createdBy}
          </p>
          <div className="plan-md text-[15px] leading-relaxed">
            <ReactMarkdown
              components={{
                h2: (p) => <h2 className="mb-2 mt-6 text-lg font-semibold text-[#0F3D3E] first:mt-0" {...p} />,
                h3: (p) => <h3 className="mb-1.5 mt-4 font-semibold" {...p} />,
                p: (p) => <p className="my-2" {...p} />,
                ul: (p) => <ul className="my-2 list-disc space-y-1 pl-5" {...p} />,
                ol: (p) => <ol className="my-2 list-decimal space-y-1.5 pl-5" {...p} />,
                strong: (p) => <strong className="font-semibold text-[#0F3D3E]" {...p} />,
                em: (p) => <em className="text-[#5B6B6C]" {...p} />,
              }}
            >
              {open.content}
            </ReactMarkdown>
          </div>
        </article>
      )}

      {plans.length > 1 && (
        <section className="rounded-2xl border border-[#E7E3DA] bg-white p-4">
          <h2 className="text-sm font-semibold">Earlier plans</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {plans.map((p) => (
              <li key={p.id}>
                <button onClick={() => setOpenId(p.id)} className={p.id === open?.id ? "font-medium text-[#0F3D3E]" : "text-[#5B6B6C] underline"}>
                  {p.title} · {p.createdBy}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
