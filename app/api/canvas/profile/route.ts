import { NextResponse, type NextRequest } from "next/server"
import * as z from "zod/v4"
import { fail, requireMember } from "@/lib/canvas/http"
import { HOUSEHOLD_KEY } from "@/lib/canvas/questions"
import { listProfiles, saveProfile } from "@/lib/canvas/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  try {
    return NextResponse.json({ ok: true, profiles: await listProfiles() })
  } catch (e) {
    return fail(e)
  }
}

const Body = z.object({
  key: z.string().max(60),
  answers: z.record(
    z.string().max(60),
    z.union([
      z.string().max(4000),
      z.number(),
      z.null(),
      z.array(z.string().max(200)).max(20),
      z.array(z.object({ name: z.string().max(80), dob: z.string().max(10) })).max(15),
    ]),
  ),
})

// Each member edits their own answers; either partner edits the household ones.
export async function PUT(request: NextRequest) {
  const who = await requireMember()
  if (who instanceof NextResponse) return who
  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 })
  const { key, answers } = parsed.data
  if (key !== who && key !== HOUSEHOLD_KEY) {
    return NextResponse.json({ ok: false, error: "You can only edit your own answers." }, { status: 403 })
  }
  try {
    await saveProfile(key, answers)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return fail(e)
  }
}
