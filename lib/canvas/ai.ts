// Claude does two jobs: read an uploaded document into canvas items, and write
// the household action plan from the numbers calc.ts produced.

import Anthropic from "@anthropic-ai/sdk"
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod"
import * as z from "zod/v4"
import { KINDS, type Actual, type Answers, type Item } from "./types"

const MODEL = "claude-opus-5-5"
// Server-side fallback: if the model declines a request, the API re-runs it on
// a fallback model chosen by refusal category, inside the same call.
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }

const client = () => new Anthropic() // reads ANTHROPIC_API_KEY

// ---------- Document extraction ----------

const ExtractedItem = z.object({
  name: z.string().describe("Short label, e.g. 'Visa Desjardins ••1234', 'Salary — Pam', 'House — 12 rue X'"),
  kind: z.enum(KINDS),
  owner: z.string().describe("A member name from the list, or 'Joint'"),
  category: z.string(),
  value: z.number().nullable().describe("Balance, market value or amount owed, in CAD"),
  monthly: z.number().nullable().describe("Monthly amount in CAD (income, expense, minimum payment)"),
  rate: z.number().nullable().describe("Annual interest rate or return in percent, e.g. 20.99"),
  institution: z.string(),
  linkedTo: z.string().describe("For a mortgage/HELOC: the property name it is secured on; else empty"),
  dueDate: z.string().nullable().describe("YYYY-MM-DD"),
  accountType: z.string(),
  notes: z.string(),
  matchesExisting: z.string().nullable().describe("Exact name of an existing canvas item this updates, or null"),
})

const Extraction = z.object({
  documentType: z.string(),
  summary: z.string().describe("Two or three sentences on what the document shows"),
  items: z.array(ExtractedItem),
  followUps: z.array(z.string()).describe("Questions for the family where the document was unclear"),
})
export type ExtractionResult = z.infer<typeof Extraction>

const EXTRACT_SYSTEM = `You read financial documents for a Canadian (Quebec) household's financial canvas and turn them into canvas items.

Item kinds:
- Cash: chequing/savings balances. Investment: TFSA/CELI, RRSP/REER, FHSA/CELIAPP, RESP/REEE, non-registered, crypto, pension (value = market value). Property: real estate (value = market value, or municipal assessment if that is all you have — say so in notes). Other asset: vehicles, business equity, etc.
- Debt: credit cards, lines of credit, loans, mortgages, CRA/Revenu Québec balances owing (value = balance owed, monthly = required or minimum payment, rate = annual %). A mortgage's linkedTo is the property's name or address.
- Income: take-home (net) income per month. Expense: recurring monthly costs. Invoice: money owed TO the family (unpaid invoices), value = amount due, dueDate set.

Rules:
- Use the balance on the statement date. Amounts in CAD; convert other currencies and note the rate used.
- Convert to monthly: weekly ×52/12, every 2 weeks ×26/12, twice a month ×2, yearly ÷12.
- For bank or card transaction lists, do NOT create one item per transaction. Group recurring spending into monthly Expense items by category (housing, groceries, transport, insurance, phone/internet, subscriptions, childcare, restaurants…), averaging over the months shown, and say over how many months in notes.
- Never write full account, card or SIN numbers. Last 4 digits at most.
- Owner: the uploader unless the document names both partners or a joint account (then "Joint"), or clearly belongs to the other member.
- If an item matches one already on the canvas (same account or property), set matchesExisting to that exact existing name so it is updated instead of duplicated.
- When something is unclear (missing rate, unknown minimum payment), still create the item with what you know and add a follow-up question.
- If the document is not financial or unreadable, return no items and explain in summary.`

export async function extractDocument(opts: {
  file: { bytes: ArrayBuffer; mediaType: string; filename: string }
  uploader: string
  members: string[]
  existing: Item[]
  hint?: string
  docType?: string
  docDescription?: string
  belongsTo?: string
}): Promise<ExtractionResult> {
  const { file } = opts
  const data = Buffer.from(file.bytes).toString("base64")
  let source: Anthropic.Beta.BetaContentBlockParam
  if (file.mediaType === "application/pdf") {
    source = { type: "document", title: file.filename, source: { type: "base64", media_type: "application/pdf", data } }
  } else if (/^image\/(png|jpeg|gif|webp)$/.test(file.mediaType)) {
    source = {
      type: "image",
      source: { type: "base64", media_type: file.mediaType as "image/png" | "image/jpeg" | "image/gif" | "image/webp", data },
    }
  } else {
    source = {
      type: "document",
      title: file.filename,
      source: { type: "text", media_type: "text/plain", data: Buffer.from(file.bytes).toString("utf8") },
    }
  }

  const existing = opts.existing.map((i) => `- ${i.name} (${i.kind}, ${i.owner})`).join("\n") || "(empty)"
  const response = await client().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "medium", format: betaZodOutputFormat(Extraction) },
    system: EXTRACT_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          source,
          {
            type: "text",
            text: `Uploaded by: ${opts.uploader}
Household members: ${opts.members.join(", ")} (plus "Joint")
File name: ${file.filename}
Today: ${new Date().toISOString().slice(0, 10)}
${opts.docType ? `The uploader says this document is: ${opts.docType}${opts.docDescription ? ` — ${opts.docDescription}` : ""}\n` : ""}${
              opts.belongsTo ? `It belongs to: ${opts.belongsTo} (use this as the owner unless the document clearly says otherwise)\n` : ""
            }${opts.hint ? `Note from the uploader: ${opts.hint}\n` : ""}
Items already on the canvas:
${existing}

Extract the canvas items from this document.`,
          },
        ],
      },
    ],
  })

  if (response.stop_reason === "refusal") throw new Error("The document could not be processed.")
  if (!response.parsed_output) throw new Error("The document could not be read. Try a clearer PDF or photo.")
  return response.parsed_output
}

// ---------- Action plan ----------

const PLAN_SYSTEM = `You are a fee-only financial planner (CFP / Pl. Fin. style) working for a Canadian family in Quebec. You are given their full financial canvas, the numbers already computed (net worth, cash flow, debt payoff simulations) and their questionnaire answers.

Write their action plan in Markdown. Use the computed numbers as given; do not recompute them. Be specific to their situation: name their actual accounts, debts and properties, with dollar amounts and dates. Prefer few, high-impact actions over long generic lists. Speak to both partners as a team, without blame.

Structure:
## Where you are today
4–6 bullets: net worth, monthly cash flow, debt load and its cost per month, emergency cushion, what is going well.
## Red flags
Only real ones, most urgent first. Skip the section if there are none.
## Your plan
### Next 30 days
### Next 90 days
### Next 12 months
Numbered, concrete steps (who does what, how much, where).
## Debt strategy
Which order to pay debts and why (compare avalanche vs snowball results provided), what to call each lender about (rate reduction, consolidation, renegotiating payment dates), and whether consolidating through a lower-rate product or mortgage refinance is worth exploring. If debt is clearly unmanageable, mention that a licensed insolvency trustee (syndic autorisé en insolvabilité) offers a free consultation about a consumer proposal — once, factually.
## Cash flow system
A simple bills/spending/savings account set-up adapted to how they are paid and how they share expenses.
## Investing and registered accounts
TFSA/CELI, RRSP/REER, FHSA/CELIAPP, RESP/REEE (with the 20% federal CESG and Quebec's QESI), in the right order for their goals and tax brackets; their risk profile. Do not recommend individual securities.
## Real estate
Equity, loan-to-value, options for each property given their plans.
## What to add next
The missing documents or answers that would sharpen this plan.

End with one line in italics: this plan is educational and does not replace advice from a licensed professional.
Keep it under about 1,200 words.`

export async function writePlan(input: {
  items: Item[]
  summary: unknown
  payoff: unknown
  profiles: Record<string, Answers>
  members: string[]
  language: string
  documents?: { type: string; description: string; belongsTo: string; uploaded?: string; status: string }[]
  actuals?: Actual[]
}): Promise<string> {
  const actualLines =
    (input.actuals ?? [])
      .slice()
      .sort((a, b) => a.month.localeCompare(b.month) || a.direction.localeCompare(b.direction))
      .map((a) => `- ${a.month} | ${a.owner} | ${a.direction === "Income" ? "received" : "spent"} | ${a.category} | ${a.amount}`)
      .join("\n") || "(none recorded)"
  const docs =
    (input.documents ?? [])
      .filter((d) => d.status === "Read")
      .map((d) => `- ${d.type}${d.description ? ` (${d.description})` : ""} — ${d.belongsTo}, ${d.uploaded ?? ""}`)
      .join("\n") || "(none logged)"
  const lines = input.items
    .map(
      (i) =>
        `- [${i.kind}] ${i.name} | owner ${i.owner}${i.category ? ` | ${i.category}` : ""}${i.value != null ? ` | value ${i.value}` : ""}${
          i.monthly != null ? ` | monthly ${i.monthly}` : ""
        }${i.rate != null ? ` | rate ${i.rate}%` : ""}${i.accountType ? ` | ${i.accountType}` : ""}${i.linkedTo ? ` | secured on ${i.linkedTo}` : ""}${
          i.dueDate ? ` | due ${i.dueDate}` : ""
        }${i.institution ? ` | ${i.institution}` : ""}${i.notes ? ` | note: ${i.notes.replace(/\s+/g, " ").slice(0, 200)}` : ""}`,
    )
    .join("\n")

  const stream = client().beta.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    ...FALLBACK,
    output_config: { effort: "high" },
    system: PLAN_SYSTEM,
    messages: [
      {
        role: "user",
        content: `Today: ${new Date().toISOString().slice(0, 10)}
Members: ${input.members.join(", ")}
Write the plan in: ${input.language}

<computed_numbers>
${JSON.stringify(input.summary, null, 1)}
</computed_numbers>

<debt_payoff_simulations>
${JSON.stringify(input.payoff, null, 1)}
</debt_payoff_simulations>

<questionnaire>
${JSON.stringify(input.profiles, null, 1)}
</questionnaire>

<canvas_items>
${lines || "(no items yet)"}
</canvas_items>

<actual_months>
Confirmed money actually received and spent, by month and category. Compare it with the monthly amounts on the canvas and point out where real spending differs from the plan.
${actualLines}
</actual_months>

<documents_uploaded>
${docs}
</documents_uploaded>`,
      },
    ],
  })
  const message = await stream.finalMessage()
  if (message.stop_reason === "refusal") throw new Error("The plan could not be generated.")
  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim()
  if (!text) throw new Error("The plan came back empty. Please try again.")
  return text
}
