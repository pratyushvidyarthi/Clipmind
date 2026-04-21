export function categorize(text) {
  if (!text) return 'text'
  const t = text.trim()

  if (/^https?:\/\//i.test(t)) return 'link'
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return 'email'
  if (/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(t.replace(/\s/g, ''))) return 'phone'
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t) || /^rgb\(/.test(t) || /^rgba\(/.test(t) || /^hsl\(/.test(t)) return 'color'
  if (/\b(const|let|var|def|import|export|function|class|=>|{|}|\bif\b|\bfor\b|\bwhile\b|\breturn\b)/.test(t)) return 'code'

  return 'text'
}
