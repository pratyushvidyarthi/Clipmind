const PALETTE = [
  { bg: 'rgba(244,63,94,0.08)',  border: '#f43f5e', text: '#fda4af', badgeCls: 'bg-rose-500/20 text-rose-300' },
  { bg: 'rgba(249,115,22,0.08)', border: '#f97316', text: '#fdba74', badgeCls: 'bg-orange-500/20 text-orange-300' },
  { bg: 'rgba(234,179,8,0.08)',  border: '#eab308', text: '#fde047', badgeCls: 'bg-yellow-500/20 text-yellow-300' },
  { bg: 'rgba(34,197,94,0.08)',  border: '#22c55e', text: '#86efac', badgeCls: 'bg-green-500/20 text-green-300' },
  { bg: 'rgba(20,184,166,0.08)', border: '#14b8a6', text: '#5eead4', badgeCls: 'bg-teal-500/20 text-teal-300' },
  { bg: 'rgba(6,182,212,0.08)',  border: '#06b6d4', text: '#67e8f9', badgeCls: 'bg-cyan-500/20 text-cyan-300' },
  { bg: 'rgba(99,102,241,0.08)', border: '#6366f1', text: '#a5b4fc', badgeCls: 'bg-violet-500/20 text-violet-300' },
  { bg: 'rgba(168,85,247,0.08)', border: '#a855f7', text: '#d8b4fe', badgeCls: 'bg-purple-500/20 text-purple-300' },
  { bg: 'rgba(236,72,153,0.08)', border: '#ec4899', text: '#f9a8d4', badgeCls: 'bg-pink-500/20 text-pink-300' },
  { bg: 'rgba(14,165,233,0.08)', border: '#0ea5e9', text: '#7dd3fc', badgeCls: 'bg-sky-500/20 text-sky-300' },
]

export function getAppColor(name) {
  if (!name) return null
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xff
  return PALETTE[hash % PALETTE.length]
}
