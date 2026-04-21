import ClipCard from './ClipCard.jsx'

export default function ClipList({ clips, onTogglePin, onDelete }) {
  const pinned = clips.filter((c) => c.is_pinned)
  const recent = clips.filter((c) => !c.is_pinned)

  if (clips.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-white/30 gap-2">
        <span className="text-4xl">📋</span>
        <p className="text-sm">No clips yet. Start copying!</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
      {pinned.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <span>📌</span> Pinned
          </h3>
          <div className="space-y-2">
            {pinned.map((clip) => (
              <ClipCard key={clip.id} clip={clip} onTogglePin={onTogglePin} onDelete={onDelete} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section>
          {pinned.length > 0 && (
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Recent</h3>
          )}
          <div className="space-y-2">
            {recent.map((clip) => (
              <ClipCard key={clip.id} clip={clip} onTogglePin={onTogglePin} onDelete={onDelete} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
