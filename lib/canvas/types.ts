// Shared shapes for the Family Financial Canvas (/canvas).

export const KINDS = [
  "Cash",
  "Investment",
  "Property",
  "Other asset",
  "Debt",
  "Income",
  "Expense",
  "Invoice",
] as const
export type Kind = (typeof KINDS)[number]

export const ASSET_KINDS: Kind[] = ["Cash", "Investment", "Property", "Other asset"]
export const MONTHLY_KINDS: Kind[] = ["Income", "Expense"]

export type Item = {
  id?: string
  name: string
  kind: Kind
  owner: string // a member name, or "Joint"
  category?: string
  value?: number | null // balance / market value / amount owed
  monthly?: number | null // monthly income, expense, payment or contribution
  rate?: number | null // annual %, e.g. 19.99
  institution?: string
  linkedTo?: string // mortgage → property name
  dueDate?: string | null // YYYY-MM-DD
  accountType?: string
  notes?: string
  source?: string
  updatedBy?: string
  updated?: string
}

export type Person = { name: string; dob: string } // dob: YYYY-MM-DD
export type Answers = Record<string, string | string[] | number | null | Person[]>

export type Plan = {
  id: string
  title: string
  content: string
  createdBy: string
  created: string
}

export const JOINT = "Joint"

// What a document is, picked by the uploader. `gather` is the checklist line it
// ticks off on the Add screen.
export const DOC_TYPES = [
  { type: "Bank statement", gather: "Bank statements — chequing & savings (last 3 months)" },
  { type: "Credit card", gather: "Credit card statements" },
  { type: "Loan / line of credit", gather: "Lines of credit & personal / car loans" },
  { type: "Mortgage", gather: "Mortgage statements or renewal letters" },
  { type: "Property assessment", gather: "Municipal assessment (évaluation foncière) for each property" },
  { type: "Investment", gather: "Investment statements: TFSA/CELI, RRSP/REER, FHSA/CELIAPP, RESP/REEE, pension" },
  { type: "Crypto", gather: "Crypto exports (e.g. Coinbase CSV)" },
  { type: "Pay stub / income", gather: "Pay stubs (last 2) or business income summary" },
  { type: "Invoice", gather: "Unpaid invoices (business)" },
  { type: "Tax notice", gather: "CRA / Revenu Québec notices of assessment or balances owing" },
  { type: "Other", gather: "" },
] as const
export type DocType = (typeof DOC_TYPES)[number]["type"]

export type DocLog = {
  id?: string
  file: string
  type: DocType
  description: string
  belongsTo: string
  uploadedBy?: string
  uploaded?: string
  itemsFound: number
  summary: string
  status: "Read" | "Failed"
}

// Money actually received or spent in a month, by category (confirmed only).
export type Actual = {
  id: string
  month: string // YYYY-MM
  owner: string
  direction: "Income" | "Expense"
  category: string
  amount: number
}
