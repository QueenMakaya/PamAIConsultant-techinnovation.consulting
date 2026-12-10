// Airtable storage for the canvas. Base "Family Financial Canvas" with three
// tables: Items, Profiles, Plans. Fields are addressed by name.

import { KINDS, type Actual, type Answers, type DocLog, type DocType, type Item, type Kind, type Plan } from "./types"

const BASE = () => process.env.CANVAS_BASE_ID || "apptRPLH96EUReUot"

export class StoreError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(`airtable ${status}: ${detail}`)
  }
}

function token(): string {
  const value = process.env.CANVAS_AIRTABLE_TOKEN || process.env.AIRTABLE_TOKEN
  if (!value) throw new StoreError(500, "CANVAS_AIRTABLE_TOKEN is not set on the server.")
  return value
}

type Rec = { id: string; fields: Record<string, unknown> }

async function call(path: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(`https://api.airtable.com/v0/${BASE()}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    throw new StoreError(res.status, detail.slice(0, 400))
  }
  return res.json()
}

async function listAll(table: string, query = ""): Promise<Rec[]> {
  const out: Rec[] = []
  let offset: string | undefined
  do {
    const qs = new URLSearchParams(query)
    if (offset) qs.set("offset", offset)
    const page = (await call(`${encodeURIComponent(table)}?${qs}`)) as { records: Rec[]; offset?: string }
    out.push(...page.records)
    offset = page.offset
  } while (offset)
  return out
}

function chunks<T>(list: T[], size = 10): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

const today = () => new Date().toISOString().slice(0, 10)

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}
function str(v: unknown): string {
  return typeof v === "string" ? v : ""
}

// ---------- Items ----------

function toItem(r: Rec): Item {
  const f = r.fields
  const kind = str(f.Kind) as Kind
  return {
    id: r.id,
    name: str(f.Name),
    kind: KINDS.includes(kind) ? kind : "Other asset",
    owner: str(f.Owner) || "Joint",
    category: str(f.Category),
    value: num(f.Value),
    monthly: num(f.Monthly),
    rate: num(f.Rate),
    institution: str(f["Institution"]),
    linkedTo: str(f["Linked To"]),
    dueDate: str(f["Due Date"]) || null,
    accountType: str(f["Account Type"]),
    notes: str(f.Notes),
    source: str(f.Source),
    updatedBy: str(f["Updated By"]),
    updated: str(f.Updated),
  }
}

function toFields(item: Partial<Item>, by: string): Record<string, unknown> {
  const f: Record<string, unknown> = { "Updated By": by, Updated: today() }
  const set = (key: string, v: unknown) => {
    if (v !== undefined) f[key] = v === "" ? null : v
  }
  set("Name", item.name)
  set("Kind", item.kind)
  set("Owner", item.owner)
  set("Category", item.category)
  set("Value", item.value)
  set("Monthly", item.monthly)
  set("Rate", item.rate)
  set("Institution", item.institution)
  set("Linked To", item.linkedTo)
  set("Due Date", item.dueDate)
  set("Account Type", item.accountType)
  set("Notes", item.notes)
  set("Source", item.source)
  return f
}

export async function listItems(): Promise<Item[]> {
  return (await listAll("Items")).map(toItem).filter((i) => i.name)
}

export async function createItems(items: Item[], by: string): Promise<Item[]> {
  const created: Item[] = []
  for (const group of chunks(items)) {
    const res = (await call("Items", {
      method: "POST",
      body: JSON.stringify({ typecast: true, records: group.map((i) => ({ fields: toFields(i, by) })) }),
    })) as { records: Rec[] }
    created.push(...res.records.map(toItem))
  }
  return created
}

export async function updateItem(id: string, patch: Partial<Item>, by: string): Promise<Item> {
  const res = (await call("Items", {
    method: "PATCH",
    body: JSON.stringify({ typecast: true, records: [{ id, fields: toFields(patch, by) }] }),
  })) as { records: Rec[] }
  return toItem(res.records[0])
}

export async function deleteItem(id: string): Promise<void> {
  await call(`Items/${encodeURIComponent(id)}`, { method: "DELETE" })
}

// ---------- Profiles ----------

export async function listProfiles(): Promise<Record<string, Answers>> {
  const out: Record<string, Answers> = {}
  for (const r of await listAll("Profiles")) {
    const key = str(r.fields.Key)
    if (!key) continue
    try {
      out[key] = JSON.parse(str(r.fields.Answers) || "{}")
    } catch {
      out[key] = {}
    }
  }
  return out
}

export async function saveProfile(key: string, answers: Answers): Promise<void> {
  const existing = (await listAll("Profiles")).find((r) => str(r.fields.Key) === key)
  const fields = { Key: key, Answers: JSON.stringify(answers, null, 1), Updated: today() }
  if (existing) {
    await call("Profiles", { method: "PATCH", body: JSON.stringify({ records: [{ id: existing.id, fields }] }) })
  } else {
    await call("Profiles", { method: "POST", body: JSON.stringify({ records: [{ fields }] }) })
  }
}

// ---------- Plans ----------

export async function latestPlans(limit = 5): Promise<Plan[]> {
  const qs = new URLSearchParams({
    "sort[0][field]": "Created",
    "sort[0][direction]": "desc",
    pageSize: String(limit),
    maxRecords: String(limit),
  })
  const page = (await call(`Plans?${qs}`)) as { records: Rec[] }
  return page.records.map((r) => ({
    id: r.id,
    title: str(r.fields.Title),
    content: str(r.fields.Content),
    createdBy: str(r.fields["Created By"]),
    created: str(r.fields.Created),
  }))
}

export async function savePlan(title: string, content: string, snapshot: unknown, by: string): Promise<Plan> {
  const res = (await call("Plans", {
    method: "POST",
    body: JSON.stringify({
      records: [
        {
          fields: {
            Title: title,
            Content: content,
            Snapshot: JSON.stringify(snapshot).slice(0, 90000),
            "Created By": by,
            Created: today(),
          },
        },
      ],
    }),
  })) as { records: Rec[] }
  const r = res.records[0]
  return { id: r.id, title, content, createdBy: by, created: today() }
}

// ---------- Documents (upload log; files are not stored) ----------

export async function listDocuments(): Promise<DocLog[]> {
  const qs = new URLSearchParams({ "sort[0][field]": "Uploaded", "sort[0][direction]": "desc" })
  return (await listAll("Documents", qs.toString())).map((r) => ({
    id: r.id,
    file: str(r.fields.File),
    type: (str(r.fields.Type) || "Other") as DocType,
    description: str(r.fields.Description),
    belongsTo: str(r.fields["Belongs To"]),
    uploadedBy: str(r.fields["Uploaded By"]),
    uploaded: str(r.fields.Uploaded),
    itemsFound: num(r.fields["Items Found"]) ?? 0,
    summary: str(r.fields.Summary),
    status: str(r.fields.Status) === "Failed" ? "Failed" : "Read",
  }))
}

export async function logDocument(doc: DocLog, by: string): Promise<DocLog> {
  const res = (await call("Documents", {
    method: "POST",
    body: JSON.stringify({
      typecast: true,
      records: [
        {
          fields: {
            File: doc.file,
            Type: doc.type,
            Description: doc.description || null,
            "Belongs To": doc.belongsTo,
            "Uploaded By": by,
            Uploaded: today(),
            "Items Found": doc.itemsFound,
            Summary: doc.summary.slice(0, 5000) || null,
            Status: doc.status,
          },
        },
      ],
    }),
  })) as { records: Rec[] }
  return { ...doc, id: res.records[0].id, uploadedBy: by, uploaded: today() }
}

// ---------- Actuals (real money in and out, per month and category) ----------

export async function listActuals(): Promise<Actual[]> {
  return (await listAll("Actuals"))
    .map((r) => ({
      id: r.id,
      month: str(r.fields.Month),
      owner: str(r.fields.Owner) || "Joint",
      direction: (str(r.fields.Direction) === "Income" ? "Income" : "Expense") as Actual["direction"],
      category: str(r.fields.Category),
      amount: num(r.fields.Amount) ?? 0,
    }))
    .filter((a) => /^\d{4}-\d{2}$/.test(a.month))
}
