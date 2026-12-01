// Upload one document → Claude reads it → draft items come back for review.
// Nothing is saved here: the family confirms the items first.

import { NextResponse, type NextRequest } from "next/server"
import { extractDocument } from "@/lib/canvas/ai"
import { memberNames } from "@/lib/canvas/auth"
import { fail, requireMember } from "@/lib/canvas/http"
import { listItems } from "@/lib/canvas/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 300

// Vercel caps a request body at 4.5 MB.
const MAX_BYTES = 4.3 * 1024 * 1024
const TEXT_TYPES = /^text\/|^application\/(csv|json)$/

export async function POST(request: NextRequest) {
  const who = await requireMember()
  if (who instanceof NextResponse) return who

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_form" }, { status: 400 })
  }
  const file = form.get("file")
  const hint = String(form.get("hint") ?? "").slice(0, 500)
  const docType = String(form.get("docType") ?? "").slice(0, 60)
  const docDescription = String(form.get("docDescription") ?? "").slice(0, 200)
  const belongsTo = String(form.get("belongsTo") ?? "").slice(0, 60)
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ ok: false, error: "No file received." }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { ok: false, error: "File is over 4 MB. Split the PDF, or take a photo of the key page." },
      { status: 413 },
    )
  }
  let mediaType = file.type || "application/octet-stream"
  if (/\.csv$/i.test(file.name)) mediaType = "text/csv"
  const supported = mediaType === "application/pdf" || /^image\/(png|jpeg|gif|webp)$/.test(mediaType) || TEXT_TYPES.test(mediaType)
  if (!supported) {
    return NextResponse.json(
      { ok: false, error: "Use a PDF, a photo (JPG/PNG) or a CSV. For Excel, export to CSV or PDF first." },
      { status: 415 },
    )
  }

  try {
    const result = await extractDocument({
      file: { bytes: await file.arrayBuffer(), mediaType, filename: file.name },
      uploader: who,
      members: memberNames(),
      existing: await listItems(),
      hint,
      docType,
      docDescription,
      belongsTo,
    })
    return NextResponse.json({ ok: true, filename: file.name, ...result })
  } catch (e) {
    return fail(e)
  }
}
