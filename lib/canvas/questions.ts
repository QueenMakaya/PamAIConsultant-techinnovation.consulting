// The questionnaire. Personal questions are answered by each member; household
// questions are shared (either partner can edit them).

export type Question = {
  id: string
  label: string
  help?: string
  type: "text" | "number" | "date" | "select" | "multi" | "textarea" | "people"
  options?: string[]
}

export const PERSONAL: Question[] = [
  { id: "birth_date", label: "Your date of birth", type: "date" },
  {
    id: "work",
    label: "How do you earn your income?",
    type: "select",
    options: ["Salaried employee", "Self-employed / business owner", "Both", "Between jobs", "Retired", "Other"],
  },
  {
    id: "pay_frequency",
    label: "How often are you paid?",
    type: "select",
    options: ["Weekly", "Every 2 weeks", "Twice a month", "Monthly", "Irregular"],
  },
  {
    id: "income_stability",
    label: "How stable is your income over the next 12 months?",
    type: "select",
    options: ["Very stable", "Mostly stable", "Variable", "Uncertain"],
  },
  {
    id: "credit_score",
    label: "Your credit score (approximate)",
    help: "Borrowell or Credit Karma show it for free.",
    type: "select",
    options: ["Below 600", "600–659", "660–724", "725–759", "760+", "I don't know"],
  },
  {
    id: "risk",
    label: "If your investments dropped 20% in a month, you would…",
    type: "select",
    options: ["Sell to stop the loss", "Wait and do nothing", "Buy more", "I don't invest yet"],
  },
  {
    id: "registered_room",
    label: "Contribution room you know about (TFSA/CELI, RRSP/REER, FHSA/CELIAPP)",
    help: "From My CRA Account / Mon dossier. Leave blank if unknown.",
    type: "textarea",
  },
  { id: "retire_age", label: "At what age would you like to stop working (or have the choice)?", type: "number" },
  {
    id: "money_style",
    label: "With money, you are more of a…",
    type: "select",
    options: ["Saver", "Spender", "Avoider (I prefer not to look)", "Planner", "It depends"],
  },
  { id: "worry", label: "Your biggest money worry right now", type: "textarea" },
]

export const HOUSEHOLD: Question[] = [
  {
    id: "goals",
    label: "Top priorities for the next 3 years (pick up to 4)",
    type: "multi",
    options: [
      "Get out of high-interest debt",
      "Build an emergency fund",
      "Lower our monthly payments",
      "Buy a home / another property",
      "Grow the rental / real estate portfolio",
      "Invest more for retirement",
      "Save for the kids' education (RESP/REEE)",
      "Grow a business",
      "Travel / quality of life",
      "Help family",
    ],
  },
  { id: "goal_details", label: "Describe the goals with amounts and dates if you have them", type: "textarea" },
  {
    id: "children",
    label: "Children and other dependents",
    help: "Add each one with the + button.",
    type: "people",
  },
  {
    id: "split",
    label: "How do you share expenses today?",
    type: "select",
    options: ["Everything joint", "Proportional to income", "50/50", "Each pays specific bills", "Mostly separate"],
  },
  { id: "emergency_target", label: "Emergency fund target (months of expenses)", type: "number" },
  { id: "extra_for_debt", label: "Extra amount per month you could put on debt or savings ($)", type: "number" },
  {
    id: "properties_plan",
    label: "Plans for your properties",
    type: "multi",
    options: ["Keep as is", "Refinance / renegotiate the mortgage", "Sell one", "Rent out (more)", "Buy another", "Not sure"],
  },
  { id: "big_expenses", label: "Big expenses expected in the next 12 months", type: "textarea" },
  {
    id: "province",
    label: "Province of residence",
    type: "select",
    options: ["Quebec", "Ontario", "Other province"],
  },
  { id: "plan_language", label: "Language for the action plan", type: "select", options: ["English", "Français"] },
  { id: "anything_else", label: "Anything else the advisor should know", type: "textarea" },
]

export const HOUSEHOLD_KEY = "Household"

// Age in whole years on a given day, from a YYYY-MM-DD date of birth.
export function ageFrom(dob: string, today = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  let age = today.getFullYear() - y
  if (today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d)) age--
  return age >= 0 && age < 130 ? age : null
}
