import { randomBytes } from "crypto"
import { NextResponse } from "next/server"
import { getSessionUser } from "@/lib/auth"
import { SCOPES, linkedinConfigured, redirectUri } from "@/lib/linkedin/client"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await getSessionUser()
  if (user?.role !== "admin") return NextResponse.json({ error: "No autorizado" }, { status: 403 })
  const back = new URL("/linkedin", redirectUri())
  if (!linkedinConfigured()) {
    back.searchParams.set("li", "sin-claves")
    return NextResponse.redirect(back)
  }
  const state = randomBytes(24).toString("hex")
  const url = new URL("https://www.linkedin.com/oauth/v2/authorization")
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: process.env.LINKEDIN_CLIENT_ID ?? "",
    redirect_uri: redirectUri(),
    state,
    scope: SCOPES,
  }).toString()
  const res = NextResponse.redirect(url)
  res.cookies.set("li_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // vuelve desde linkedin.com con una navegación GET
    path: "/linkedin",
    maxAge: 600,
  })
  return res
}
