import { NextResponse, type NextRequest } from "next/server"
import { writePlan } from "@/lib/canvas/ai"
import { memberNames } from "@/lib/canvas/auth"
import { simulatePayoff, summarize } from "@/lib/canvas/calc"
import { fail, requireMember } from "@/lib/canvas/http"
import { HOUSEHOLD_KEY, ageFrom } from "@/lib/canvas/questions"
import type { Answers, Person } from "@/lib/canvas/types"
import { latestPlans, listActuals, listDocuments, listItems, listProfiles, savePlan } from "@/lib/canvas/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 300

export async function GET() {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  try {
    return NextResponse.json({ ok: true, plans: await latestPlans(5) })
  } catch (e) {
    return fail(e)
  }
}

export async function POST(_request: NextRequest) {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  try {
    const [items, profiles, documents, actuals] = await Promise.all([
      listItems(),
      listProfiles(),
      listDocuments().catch(() => []),
      listActuals().catch(() => []),
    ])
    if (items.length === 0) {
      return NextResponse.json({ ok: false, error: "Add a few items to the canvas first." }, { status: 400 })
    }
    const household = profiles[HOUSEHOLD_KEY] ?? {}
    const extra = Number(household.extra_for_debt) || 0
    const summary = summarize(items)
    const strip = (r: ReturnType<typeof simulatePayoff>) => ({ ...r, timeline: undefined })
    const payoff = {
      extraPerMonth: extra,
      cardsAndLoansOnly: {
        minimumsOnly: strip(simulatePayoff(items, "minimums", 0, false)),
        avalanche: strip(simulatePayoff(items, "avalanche", extra, false)),
        snowball: strip(simulatePayoff(items, "snowball", extra, false)),
      },
      includingMortgages: {
        minimumsOnly: strip(simulatePayoff(items, "minimums", 0, true)),
        avalanche: strip(simulatePayoff(items, "avalanche", extra, true)),
      },
    }
    const language = household.plan_language === "Français" ? "French (Québec)" : "English"
    // Give the model ages, not just dates, so it never has to work them out.
    const withAges: Record<string, Answers & Record<string, unknown>> = {}
    for (const [key, a] of Object.entries(profiles)) {
      const out: Record<string, unknown> = { ...a }
      if (typeof a.birth_date === "string") out.age_today = ageFrom(a.birth_date)
      if (Array.isArray(a.children)) {
        out.children = (a.children as Person[]).map((c) => ({ ...c, age_today: ageFrom(c.dob) }))
      }
      withAges[key] = out as Answers
    }
    const content = await writePlan({ items, summary, payoff, profiles: withAges, members: memberNames(), language, documents, actuals })
    const date = new Date().toISOString().slice(0, 10)
    const plan = await savePlan(`Plan — ${date}`, content, { summary, payoff }, who)
    return NextResponse.json({ ok: true, plan })
  } catch (e) {
    return fail(e)
  }
}
