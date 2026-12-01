// Family-only sign-in. Each member has a personal access code, set on the
// server as CANVAS_MEMBERS="Pam:long-code-1,William:long-code-2".
// A signed, httpOnly cookie keeps the member signed in for 90 days.

import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

export const COOKIE = "canvas_session"
const MAX_AGE = 60 * 60 * 24 * 90

export function members(): { name: string; code: string }[] {
  return (process.env.CANVAS_MEMBERS ?? "")
    .split(",")
    .map((pair) => {
      const i = pair.indexOf(":")
      return { name: pair.slice(0, i).trim(), code: pair.slice(i + 1).trim() }
    })
    .filter((m) => m.name && m.code.length >= 6)
}

export function memberNames(): string[] {
  return members().map((m) => m.name)
}

function secret(): string {
  const s = process.env.CANVAS_SECRET
  if (!s || s.length < 16) throw new Error("CANVAS_SECRET must be set (16+ characters).")
  return s
}

function same(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url")
}

export function checkCode(name: string, code: string): string | null {
  const m = members().find((x) => x.name.toLowerCase() === name.trim().toLowerCase())
  if (!m || !same(code.trim(), m.code)) return null
  return m.name
}

export function sessionValue(name: string): string {
  const payload = `${Buffer.from(name).toString("base64url")}.${Date.now() + MAX_AGE * 1000}`
  return `${payload}.${sign(payload)}`
}

export const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
}

// Returns the signed-in member's name, or null.
export async function currentMember(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value
  if (!raw) return null
  const parts = raw.split(".")
  if (parts.length !== 3) return null
  const [nameB64, exp, sig] = parts
  try {
    if (!same(sig, sign(`${nameB64}.${exp}`))) return null
  } catch {
    return null
  }
  if (Number(exp) < Date.now()) return null
  const name = Buffer.from(nameB64, "base64url").toString()
  // A member removed from CANVAS_MEMBERS loses access immediately.
  return memberNames().includes(name) ? name : null
}
