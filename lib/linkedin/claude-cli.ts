import { spawn } from "child_process"
import { tmpdir } from "os"

// Solo en local: usa la sesión de Claude Code de esta PC en vez de una API de pago.
// Se activa con LINKEDIN_WRITER=claude y nunca en producción.
export const claudeWriterEnabled = () => process.env.LINKEDIN_WRITER === "claude" && process.env.NODE_ENV !== "production"

export function askClaude(prompt: string): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    // Sin herramientas, sin MCP y sin ajustes del proyecto: solo recibe texto y devuelve texto.
    // El prompt va por stdin, así que nada de lo escrito en el admin llega a una línea de comandos.
    const env = { ...process.env }
    for (const k of ["DATABASE_URL", "SESSION_SECRET", "GEMINI_API_KEY", "RESEND_API_KEY", "LINKEDIN_CLIENT_SECRET"]) delete env[k]
    const child = spawn(
      "claude",
      ["-p", "--model", "opus", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--disable-slash-commands",
        "--no-session-persistence", "--output-format", "text", "--system-prompt", "Eres un escritor. Devuelves solo el JSON que se te pide."],
      { cwd: tmpdir(), env, windowsHide: true },
    )
    let out = ""
    let err = ""
    const timer = setTimeout(() => child.kill(), 120_000)
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (err += d))
    child.on("error", () => {
      clearTimeout(timer)
      resolve({ ok: false, error: "No encuentro Claude Code en esta PC" })
    })
    child.on("close", (code) => {
      clearTimeout(timer)
      if (code === 0 && out.trim()) return resolve({ ok: true, text: out })
      console.error("linkedin claude:", code, (err || out).slice(0, 300))
      resolve({ ok: false, error: "Claude Code no respondió. Comprueba que tu sesión siga iniciada." })
    })
    child.stdin.on("error", () => {})
    child.stdin.end(prompt)
  })
}
