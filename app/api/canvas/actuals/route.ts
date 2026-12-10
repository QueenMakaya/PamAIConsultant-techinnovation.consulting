import { NextResponse } from "next/server"
import { fail, requireMember } from "@/lib/canvas/http"
import { listActuals } from "@/lib/canvas/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  try {
    return NextResponse.json({ ok: true, actuals: await listActuals() })
  } catch (e) {
    return fail(e)
  }
}
