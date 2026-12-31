// "commentary" usa el formato little de LinkedIn: los caracteres reservados van con barra
// invertida o el texto se corta. Los hashtags (#palabra) se dejan sin escapar.
// https://learn.microsoft.com/linkedin/marketing/community-management/shares/little-text-format
export function toCommentary(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .trim()
    .replace(/[\\|{}@[\]()<>*_~]|#/gu, (ch, i: number, all: string) => {
      if (ch !== "#") return `\\${ch}`
      const prev = i === 0 ? " " : all[i - 1]
      return /\s/.test(prev) && /[\p{L}\p{N}]/u.test(all[i + 1] ?? "") ? "#" : "\\#"
    })
}
