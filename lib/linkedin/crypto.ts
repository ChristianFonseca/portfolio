import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "crypto"

// El token de LinkedIn permite publicar en nombre de Christian: en la base va cifrado
// (AES-256-GCM) con una clave derivada de SESSION_SECRET. Si ese secreto se rota, hay
// que volver a conectar la cuenta.
function key(): Buffer {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error("SESSION_SECRET is not set")
  return Buffer.from(hkdfSync("sha256", secret, "portfolio", "linkedin-token", 32))
}

export function seal(text: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv("aes-256-gcm", key(), iv)
  const body = Buffer.concat([c.update(text, "utf8"), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64")
}

export function unseal(sealed: string): string | null {
  try {
    const raw = Buffer.from(sealed, "base64")
    const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12), { authTagLength: 16 })
    d.setAuthTag(raw.subarray(12, 28))
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")
  } catch {
    return null
  }
}
