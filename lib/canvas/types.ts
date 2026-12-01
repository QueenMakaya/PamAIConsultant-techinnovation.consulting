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
