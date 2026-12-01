import { NextResponse, type NextRequest } from "next/server"
import * as z from "zod/v4"
import { ItemInput, fail, requireMember } from "@/lib/canvas/http"
import { createItems, deleteItem, listItems, updateItem } from "@/lib/canvas/store"
import type { Item } from "@/lib/canvas/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  try {
    return NextResponse.json({ ok: true, items: await listItems() })
  } catch (e) {
    return fail(e)
  }
}

// Save a batch: items with an id are updated, the rest are created.
export async function POST(request: NextRequest) {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  const parsed = z.object({ items: z.array(ItemInput).min(1).max(200) }).safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid_items" }, { status: 400 })
  try {
    const toCreate: Item[] = []
    const saved: Item[] = []
    for (const raw of parsed.data.items) {
      const { id, ...item } = raw
      if (id) saved.push(await updateItem(id, item as Item, who))
      else toCreate.push(item as Item)
    }
    if (toCreate.length) saved.push(...(await createItems(toCreate, who)))
    return NextResponse.json({ ok: true, items: saved })
  } catch (e) {
    return fail(e)
  }
}

export async function DELETE(request: NextRequest) {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  const id = request.nextUrl.searchParams.get("id") ?? ""
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) return NextResponse.json({ ok: false, error: "invalid_id" }, { status: 400 })
  try {
    await deleteItem(id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return fail(e)
  }
}
