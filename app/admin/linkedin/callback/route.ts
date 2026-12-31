import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth"
import { logAudit } from "@/lib/activity"
import { connectWithCode, redirectUri } from "@/lib/linkedin/client"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (user?.role !== "admin") return NextResponse.json({ error: "No autorizado" }, { status: 403 })

  const back = new URL("/linkedin", redirectUri())
  const code = req.nextUrl.searchParams.get("code")
  const state = req.nextUrl.searchParams.get("state")
  const expected = req.cookies.get("li_state")?.value
  let ok = false
  if (code && state && expected && state === expected) {
    try {
      await connectWithCode(code)
      ok = true
    } catch (error) {
      console.error("linkedin callback:", error)
    }
  }
  void logAudit({ actor: user.email, action: "linkedin.connect", ok, headers: req.headers })
  back.searchParams.set("li", ok ? "conectado" : "error")
  const res = NextResponse.redirect(back)
  res.cookies.set("li_state", "", { path: "/linkedin", maxAge: 0 })
  return res
}
