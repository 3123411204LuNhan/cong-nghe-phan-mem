const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export const plainText = (html: string) => html
  .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
  .replace(/<li\b[^>]*>/gi, "• ")
  .replace(/<br\s*\/?\s*>|<\/(p|h[1-6]|li|blockquote|div)>/gi, "\n")
  .replace(/<[^>]*>/g, "")
  .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match: string, value: string) => {
    if (!value.startsWith("#")) return entities[value] ?? match;
    const point = /^#x/i.test(value) ? Number.parseInt(value.slice(2), 16) : Number(value.slice(1));
    return point >= 1 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
  })
  .replace(/\n[ \t]+/g, "\n")
  .replace(/\n{3,}/g, "\n\n")
  .trim();
