import { memberNames, currentMember } from "@/lib/canvas/auth"
import CanvasApp from "./CanvasApp"
import Login from "./Login"

export const dynamic = "force-dynamic"

export default async function CanvasPage() {
  let member: string | null = null
  let configError = ""
  try {
    member = await currentMember()
  } catch (e) {
    configError = (e as Error).message
  }
  const members = memberNames()
  if (!members.length) configError ||= "CANVAS_MEMBERS is not set on the server."
  if (!member) return <Login members={members} configError={configError} />
  return <CanvasApp me={member} members={members} />
}
