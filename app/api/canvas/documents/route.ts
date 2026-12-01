import { NextResponse, type NextRequest } from "next/server"
import * as z from "zod/v4"
import { fail, requireMember } from "@/lib/canvas/http"
import { listDocuments, logDocument } from "@/lib/canvas/store"
import { DOC_TYPES, type DocLog } from "@/lib/canvas/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  try {
    return NextResponse.json({ ok: true, documents: await listDocuments() })
  } catch (e) {
    return fail(e)
  }
}

const Body = z.object({
  file: z.string().min(1).max(200),
  type: z.enum(DOC_TYPES.map((d) => d.type) as [string, ...string[]]),
  description: z.string().max(200),
  belongsTo: z.string().min(1).max(60),
  itemsFound: z.number().int().min(0).max(1000),
  summary: z.string().max(5000),
  status: z.enum(["Read", "Failed"]),
})

export async function POST(request: NextRequest) {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid_document" }, { status: 400 })
  try {
    return NextResponse.json({ ok: true, document: await logDocument(parsed.data as DocLog, who) })
  } catch (e) {
    return fail(e)
  }
}
