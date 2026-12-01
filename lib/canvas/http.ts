// Shared bits for the /api/canvas routes.

import { NextResponse } from "next/server"
import * as z from "zod/v4"
import { currentMember } from "./auth"
import { StoreError } from "./store"
import { KINDS } from "./types"

export async function requireMember(): Promise<string | NextResponse> {
  try {
    const name = await currentMember()
    if (name) return name
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 })
  }
  return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 })
}

export function fail(e: unknown) {
  if (e instanceof StoreError) {
    console.error("canvas store", e.status, e.detail)
    return NextResponse.json({ ok: false, error: "Storage error. Check the Airtable token and base." }, { status: 502 })
  }
  console.error("canvas", e)
  return NextResponse.json({ ok: false, error: (e as Error).message || "Unexpected error" }, { status: 500 })
}

const money = z.number().finite().min(-1e10).max(1e10).nullable().optional()
const text = (max: number) => z.string().max(max).optional()

export const ItemInput = z.object({
  id: z.string().regex(/^rec[A-Za-z0-9]{14}$/).optional(),
  name: z.string().min(1).max(200),
  kind: z.enum(KINDS),
  owner: z.string().min(1).max(60),
  category: text(120),
  value: money,
  monthly: money,
  rate: z.number().finite().min(0).max(100).nullable().optional(),
  institution: text(120),
  linkedTo: text(200),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  accountType: text(80),
  notes: text(4000),
  source: text(200),
})
