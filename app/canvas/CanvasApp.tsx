"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Overview from "./Overview"
import AddDocs from "./AddDocs"
import ItemsList from "./ItemsList"
import Goals from "./Goals"
import PlanView from "./PlanView"
import type { Actual, Answers, Item, Plan } from "@/lib/canvas/types"

const TABS = [
  { id: "overview", label: "Canvas", icon: "◎" },
  { id: "add", label: "Add", icon: "＋" },
  { id: "items", label: "Items", icon: "≡" },
  { id: "goals", label: "Goals", icon: "◇" },
  { id: "plan", label: "Plan", icon: "➜" },
] as const
type Tab = (typeof TABS)[number]["id"]

export type Shared = {
  me: string
  members: string[]
  items: Item[]
  profiles: Record<string, Answers>
  plans: Plan[]
  reload: () => Promise<void>
  setItems: (items: Item[]) => void
  setProfiles: (p: Record<string, Answers>) => void
  setPlans: (p: Plan[]) => void
  actuals: Actual[]
  go: (tab: Tab) => void
}

export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<T & { ok: boolean; error?: string }> {
  const res = await fetch(url, init)
  if (res.status === 401) {
    window.location.reload()
    throw new Error("Signed out")
  }
  const fallback =
    res.status === 413
      ? "File too large for upload (limit 4 MB)."
      : res.status === 504
        ? "Reading took too long. Try a smaller file or fewer pages."
        : `Server error (${res.status})`
  const data = await res.json().catch(() => ({ ok: false, error: fallback }))
  return data
}

export default function CanvasApp({ me, members }: { me: string; members: string[] }) {
  const [tab, setTab] = useState<Tab>("overview")
  const [items, setItems] = useState<Item[]>([])
  const [profiles, setProfiles] = useState<Record<string, Answers>>({})
  const [plans, setPlans] = useState<Plan[]>([])
  const [actuals, setActuals] = useState<Actual[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const reload = useCallback(async () => {
    setError("")
    const [a, b, c, d] = await Promise.all([
      api<{ items: Item[] }>("/api/canvas/items"),
      api<{ profiles: Record<string, Answers> }>("/api/canvas/profile"),
      api<{ plans: Plan[] }>("/api/canvas/plan"),
      api<{ actuals: Actual[] }>("/api/canvas/actuals"),
    ])
    if (!a.ok) setError(a.error || "Could not load the canvas.")
    else setItems(a.items)
    if (b.ok) setProfiles(b.profiles)
    if (c.ok) setPlans(c.plans)
    if (d.ok) setActuals(d.actuals)
    setLoading(false)
  }, [])

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("canvas-tab") as Tab | null
      if (saved && TABS.some((t) => t.id === saved)) setTab(saved)
    } catch {}
    reload()
  }, [reload])

  const go = useCallback((t: Tab) => {
    setTab(t)
    try {
      sessionStorage.setItem("canvas-tab", t)
    } catch {}
    window.scrollTo({ top: 0 })
  }, [])

  const shared: Shared = useMemo(
    () => ({ me, members, items, profiles, plans, actuals, reload, setItems, setProfiles, setPlans, go }),
    [me, members, items, profiles, plans, actuals, reload, go],
  )

  async function signOut() {
    await fetch("/api/canvas/session", { method: "DELETE" })
    window.location.reload()
  }

  return (
    <div className="mx-auto max-w-2xl pb-28">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E7E3DA] bg-[#F6F4EF]/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#5B6B6C]">Family Canvas</p>
          <h1 className="text-lg font-semibold">{TABS.find((t) => t.id === tab)?.label === "Canvas" ? "Where we are" : TABS.find((t) => t.id === tab)?.label}</h1>
        </div>
        <button onClick={signOut} className="rounded-full border border-[#D9D5CC] px-3 py-1.5 text-xs text-[#5B6B6C]">
          {me} · Sign out
        </button>
      </header>

      <main className="px-4 pt-4">
        {error && <p className="mb-4 rounded-xl bg-[#FDECEA] p-3 text-sm text-[#B42318]">{error}</p>}
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#ECE8DF]" />
            ))}
          </div>
        ) : tab === "overview" ? (
          <Overview {...shared} />
        ) : tab === "add" ? (
          <AddDocs {...shared} />
        ) : tab === "items" ? (
          <ItemsList {...shared} />
        ) : tab === "goals" ? (
          <Goals {...shared} />
        ) : (
          <PlanView {...shared} />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7E3DA] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-xs ${tab === t.id ? "font-semibold text-[#0F3D3E]" : "text-[#7A8889]"}`}
            >
              <span className={`text-lg leading-none ${tab === t.id ? "" : "opacity-70"}`}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
