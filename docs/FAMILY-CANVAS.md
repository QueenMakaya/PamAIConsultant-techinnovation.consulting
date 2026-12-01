# Family Canvas — our household financial big picture

A private app at **`/canvas`** for the two of us: upload statements, answer the
goals questions, and see net worth, cash flow, debts, properties and an AI
action plan in one place. Installs on the phone like an app.

## Why build instead of buy (research, December 2026)

| Option | Good at | Why it isn't enough alone |
|---|---|---|
| **Monarch Money** (≈ US$100/yr) | Best couples app: two logins, shared dashboard, net worth, investments | Canadian bank sync is uneven (Plaid); its own help center lists National Bank loans/liabilities as unsupported. No "upload a document" flow, no plan written for our goals. |
| **Copilot** | Polished design | iPhone/Mac only, weak for couples. |
| **Actual Budget / Firefly III** (free, self-hosted) | Budgeting, multi-user (Firefly) | Manual entry, no AI document reading, no planning. |
| **Wealthica / Waypoint** (Canadian) | TFSA/RRSP-aware net worth / couples budgeting | Aggregation or budgeting only. |

None of them does: *upload our documents → answer our goals → get a Quebec-aware
plan for both of us*. So the canvas reuses what already works here (this
Next.js site on Vercel, Airtable, Claude) and adds only that missing layer.
Monarch can still sit beside it later for automatic daily transactions.

## How it works

- **Add** — pick what the document is (Bank statement, Credit card, Mortgage…
  or Other + a description) and whose it is, then upload a PDF, photo or CSV.
  Big PDFs are split into parts on the phone automatically. Claude reads it and proposes
  items (balances, rates, minimum payments, monthly income/expenses…). We check
  them, then save. The original document is **not stored**, only the numbers.
  A document that updates an existing account updates it instead of
  duplicating it.
- **Canvas** — net worth, what's left each month, interest on cards & loans,
  emergency cushion, debt-to-income, property equity and loan-to-value, who
  holds what, and a debt-free simulator (avalanche vs snowball, with or
  without mortgages). Filter by Household / each person / Joint.
- **Goals** — household questions (shared) and personal questions (each of us
  answers our own).
- **Plan** — Claude writes a 30-day / 90-day / 12-month plan from the canvas,
  the computed numbers and our answers (English or French). Plans are kept.

All numbers are computed in code (`lib/canvas/calc.ts`); the AI reads them, it
doesn't invent them.

## Where the data lives

Airtable base **Family Financial Canvas** (`apptRPLH96EUReUot`, workspace PAM
PERSO): tables `Items`, `Profiles`, `Plans`, and `Documents` (a log of every
upload: type tag, whose, who uploaded, date, items found — not the file). Anything can be fixed directly in
Airtable too.

## Setup (once, in Vercel → Project → Settings → Environment Variables)

| Variable | Value |
|---|---|
| `CANVAS_MEMBERS` | `Pam:<long personal code>,<Partner>:<long personal code>` (6+ characters each; 12+ recommended) |
| `CANVAS_SECRET` | any random string, 32+ characters (signs the login cookie) |
| `CANVAS_AIRTABLE_TOKEN` | a personal access token from airtable.com/create/tokens with `data.records:read` + `data.records:write`, limited to the **Family Financial Canvas** base only |
| `ANTHROPIC_API_KEY` | an API key from console.anthropic.com |
| `CANVAS_BASE_ID` | optional; defaults to `apptRPLH96EUReUot` |

Then redeploy. Removing a name from `CANVAS_MEMBERS` signs that person out
immediately; changing `CANVAS_SECRET` signs everyone out.

## Install on the phone

Open `https://<your-domain>/canvas`, sign in, then:
- **iPhone (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** ⋮ → *Install app* / *Add to Home screen*.

## Cost

Claude Opus 5.5 is used for both reading and planning. A typical statement is
a few cents to read; a plan is roughly $0.10–0.30. Server-side fallback is on,
so a declined request is retried on another model automatically.

## Privacy notes

- Only the two codes in `CANVAS_MEMBERS` can open the app; the page is not
  indexed by search engines.
- Full account/card numbers are never stored (last 4 digits at most).
- Uploaded documents are sent to the Anthropic API to be read and are not kept
  by the app.

## Code map

| Piece | Where |
|---|---|
| Screens | `app/canvas/*` |
| API | `app/api/canvas/{session,items,extract,profile,plan}` |
| Numbers | `lib/canvas/calc.ts` |
| Claude prompts | `lib/canvas/ai.ts` |
| Questions | `lib/canvas/questions.ts` |
| Storage | `lib/canvas/store.ts` |
