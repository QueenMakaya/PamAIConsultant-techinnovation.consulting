import { NextResponse, type NextRequest } from "next/server"
import { COOKIE, checkCode, cookieOptions, sessionValue } from "@/lib/canvas/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Naive in-memory throttle per instance: slows down code guessing.
const attempts = new Map<string, { n: number; until: number }>()

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  const now = Date.now()
  const a = attempts.get(ip)
  if (a && a.until > now && a.n >= 8) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Try again in 15 minutes." }, { status: 429 })
  }

  let body: { name?: unknown; code?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 })
  }
  let member: string | null = null
  try {
    member = checkCode(String(body.name ?? ""), String(body.code ?? ""))
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 })
  }
  if (!member) {
    const next = a && a.until > now ? { n: a.n + 1, until: a.until } : { n: 1, until: now + 15 * 60_000 }
    attempts.set(ip, next)
    return NextResponse.json({ ok: false, error: "Name or code is incorrect." }, { status: 401 })
  }
  attempts.delete(ip)
  const res = NextResponse.json({ ok: true, member })
  res.cookies.set(COOKIE, sessionValue(member), cookieOptions)
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE, "", { ...cookieOptions, maxAge: 0 })
  return res
}
