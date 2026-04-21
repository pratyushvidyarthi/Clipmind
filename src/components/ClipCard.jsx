import { useState } from 'react'
import { formatDistanceToNow } from '../utils/time.js'
import { getAppColor } from '../utils/appColor.js'

const CATEGORY_BADGE = {
  link: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  code: 'bg-green-500/20 text-green-300 border-green-500/30',
  email: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  phone: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  color: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  text: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
}

function AppBadge({ name }) {
  const c = getAppColor(name)
  if (!c) return null
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md font-medium ${c.badgeCls}`}>
      <span className="font-bold">{name.charAt(0).toUpperCase()}</span>
      <span className="opacity-80">{name}</span>
    </span>
  )
}

export default function ClipCard({ clip, onTogglePin, onDelete }) {
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await window.clipmind.writeClipboard(clip.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const preview = clip.content.slice(0, 200) + (clip.content.length > 200 ? '...' : '')
  const badgeClass = CATEGORY_BADGE[clip.category] ?? CATEGORY_BADGE.text
  const appC = getAppColor(clip.source_app)

  return (
    <div
      className="group relative rounded-xl p-3.5 cursor-pointer transition-all border"
      style={{
        background: appC ? appC.bg : 'rgba(255,255,255,0.05)',
        borderColor: appC ? `${appC.border}25` : 'rgba(255,255,255,0.05)',
        borderLeftWidth: 3,
        borderLeftColor: clip.is_pinned ? '#6366f1' : (appC ? appC.border : 'transparent'),
      }}
      onClick={handleCopy}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${badgeClass}`}>
            {clip.category ?? 'text'}
          </span>
          {clip.source_app && <AppBadge name={clip.source_app} />}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onTogglePin(clip.id)}
            className={`p-1.5 rounded-lg hover:bg-white/10 transition-colors text-sm ${clip.is_pinned ? 'text-indigo-400' : 'text-white/40'}`}
            title={clip.is_pinned ? 'Unpin' : 'Pin'}
          >
            📌
          </button>
          <button
            onClick={() => onDelete(clip.id)}
            className="p-1.5 rounded-lg hover:bg-red-500/20 text-white/40 hover:text-red-400 transition-colors text-sm"
            title="Delete"
          >
            🗑
          </button>
        </div>
      </div>

      {clip.is_sensitive && !revealed ? (
        <div className="flex items-center gap-2">
          <p className="text-sm text-white/70 blur-sm select-none flex-1">{preview}</p>
          <button
            onClick={(e) => { e.stopPropagation(); setRevealed(true) }}
            className="shrink-0 text-xs bg-yellow-500/20 text-yellow-300 px-2 py-1 rounded-lg"
          >
            Reveal
          </button>
        </div>
      ) : (
        <p className="text-sm text-white/80 leading-relaxed break-words line-clamp-3">{preview}</p>
      )}

      {(clip.summary || clip.ai_tags) && (
        <div className="mt-2 pt-2 border-t border-white/5 space-y-1.5">
          {clip.summary && (
            <p className="text-xs text-white/55 leading-relaxed">
              <span className="text-indigo-400/70 font-medium mr-1">AI:</span>
              {clip.summary}
            </p>
          )}
          {clip.ai_tags && (
            <div className="flex gap-1 flex-wrap">
              {clip.ai_tags.split(',').map((tag) => (
                <span key={tag} className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 px-1.5 py-0.5 rounded-full">
                  #{tag.trim()}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-white/30">{formatDistanceToNow(clip.copied_at)}</span>
        {copied && <span className="text-xs text-green-400">Copied!</span>}
      </div>
    </div>
  )
}
