import { open } from "fs/promises"

export interface Mp4Info {
  seconds: number
  width: number
  height: number
}

// Lee la cabecera del MP4 sin ffmpeg: confirma que es un MP4 completo y saca duración y tamaño.
export async function readMp4(file: string): Promise<Mp4Info | null> {
  const fh = await open(file, "r")
  try {
    const { size } = await fh.stat()
    const head = Buffer.alloc(16)
    let pos = 0
    let mp4 = false
    while (pos + 8 <= size) {
      const { bytesRead } = await fh.read(head, 0, 16, pos)
      if (bytesRead < 8) return null
      const type = head.toString("latin1", 4, 8)
      let len = head.readUInt32BE(0)
      if (len === 1) len = Number(head.readBigUInt64BE(8))
      else if (len === 0) len = size - pos
      if (len < 8 || pos + len > size) return null
      // Los .mov de iPhone usan la misma estructura con la marca «qt  »
      if (pos === 0) mp4 = type === "ftyp" && head.toString("latin1", 8, 12) !== "qt  "
      if (!mp4) return null
      if (type === "moov") {
        if (len > 64 * 1024 * 1024) return null
        const moov = Buffer.alloc(len)
        await fh.read(moov, 0, len, pos)
        return parseMoov(moov)
      }
      pos += len
    }
    return null
  } catch {
    return null
  } finally {
    await fh.close()
  }
}

function parseMoov(b: Buffer): Mp4Info | null {
  const mvhd = b.indexOf("mvhd", 0, "latin1")
  if (mvhd < 0) return null
  const v1 = b[mvhd + 4] === 1
  const scale = b.readUInt32BE(mvhd + (v1 ? 24 : 16))
  const units = v1 ? Number(b.readBigUInt64BE(mvhd + 28)) : b.readUInt32BE(mvhd + 20)
  let width = 0
  let height = 0
  // La pista de audio también trae tkhd, con tamaño 0
  for (let t = b.indexOf("tkhd", 0, "latin1"); t >= 0; t = b.indexOf("tkhd", t + 4, "latin1")) {
    const at = t + (b[t + 4] === 1 ? 92 : 80)
    if (at + 8 > b.length) break
    width = Math.max(width, b.readUInt32BE(at) >>> 16)
    height = Math.max(height, b.readUInt32BE(at + 4) >>> 16)
  }
  return scale && width && height ? { seconds: units / scale, width, height } : null
}
