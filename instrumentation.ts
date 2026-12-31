// Arranca el publicador de LinkedIn. Solo donde LINKEDIN_PUBLISH=1 (el VPS): el dev local
// puede apuntar a la misma base y no debe publicar por su cuenta.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.LINKEDIN_PUBLISH === "1") {
    const { startScheduler } = await import("./lib/linkedin/scheduler")
    startScheduler()
  }
}
