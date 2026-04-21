function parseDate(dateStr) {
  if (!dateStr) return new Date(NaN)
  // SQLite returns "YYYY-MM-DD HH:MM:SS" without T or Z — normalize it
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z'
  return new Date(normalized)
}

export function formatDistanceToNow(dateStr) {
  const diff = Date.now() - parseDate(dateStr).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return parseDate(dateStr).toLocaleDateString()
}
