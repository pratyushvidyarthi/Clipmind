import { useState, useEffect, useRef } from 'react'
import { useClips } from '../hooks/useClips.js'
import { useSearch } from '../hooks/useSearch.js'
import { formatDistanceToNow } from '../utils/time.js'
import { getAppColor } from '../utils/appColor.js'

export default function QuickPaste() {
  const { clips, loading, reload } = useClips()
  const { query, setQuery, activeApp, setActiveApp, filtered } = useSearch(clips)
  const apps = [...new Set(clips.map((c) => c.source_app).filter(Boolean))]
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [animKey, setAnimKey] = useState(0)
  const listRef = useRef(null)
  const containerRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    const focusContainer = () => containerRef.current?.focus()

    window.addEventListener('focus', focusContainer)

    if (window.clipmind?.onQuickPasteReset) {
      window.clipmind.onQuickPasteReset(() => {
        setQuery('')
        setSelectedIndex(0)
        setAnimKey((k) => k + 1) // retrigger animations
        reload()                  // sync with DB — picks up clears/deletes from dashboard
        focusContainer()
      })
    }

    return () => window.removeEventListener('focus', focusContainer)
  }, [setQuery, reload])

  const handlePaste = (text) => window.clipmind.pasteClip(text)

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      window.clipmind.hideQuickPaste()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[selectedIndex]) handlePaste(filtered[selectedIndex].content)
    } else if (e.key === 'Backspace') {
      setQuery((prev) => prev.slice(0, -1))
      inputRef.current?.focus()
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      setQuery((prev) => prev + e.key)
      inputRef.current?.focus()
    }
  }

  // Scroll selected item into view
  useEffect(() => {
    const items = listRef.current?.querySelectorAll('[data-clip-item]')
    items?.[selectedIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selectedIndex])

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      autoFocus
      onKeyDown={handleKeyDown}
      className="flex flex-col h-screen bg-[#13131f] text-white overflow-hidden outline-none"
    >
      {/* Search bar */}
      <div className="relative shrink-0 px-3 pt-3 pb-2">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/25" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search clips..."
            className="w-full bg-white/5 border border-white/8 rounded-xl pl-8 pr-12 py-2.5 text-sm focus:outline-none focus:border-white/20 placeholder:text-white/20 transition-colors"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-white/20 select-none tabular-nums">
            {filtered.length}
          </span>
        </div>
      </div>

      {/* App filter */}
      {apps.length > 0 && (
        <div className="flex gap-1.5 px-3 pb-2 overflow-x-auto shrink-0" style={{ scrollbarWidth: 'none' }}>
          <button
            onClick={() => setActiveApp('all')}
            className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-medium transition-all"
            style={{
              background: activeApp === 'all' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)',
              color: activeApp === 'all' ? '#fff' : 'rgba(255,255,255,0.4)',
            }}
          >
            All
          </button>
          {apps.map((app) => {
            const c = getAppColor(app)
            const isActive = activeApp === app
            return (
              <button
                key={app}
                onClick={() => setActiveApp(app)}
                className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-medium transition-all flex items-center gap-1"
                style={{
                  background: isActive ? (c?.border + 'cc') : (c?.bg ?? 'rgba(255,255,255,0.06)'),
                  color: isActive ? '#fff' : (c?.text ?? 'rgba(255,255,255,0.4)'),
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: isActive ? 'transparent' : (c ? c.border + '35' : 'rgba(255,255,255,0.08)'),
                }}
              >
                <span>{app.charAt(0).toUpperCase()}</span>
                <span>{app.length > 8 ? app.slice(0, 8) + '…' : app}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 scrollbar-thin" ref={listRef}>
        {loading ? (
          <div className="flex items-center justify-center h-full gap-2 text-white/20 text-xs">
            <div className="w-3.5 h-3.5 rounded-full border-2 border-white/20 border-t-white/60 animate-spin" />
            Loading...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-1 text-white/20 text-xs clip-fadein">
            <span className="text-2xl">🔍</span>
            <span>No clips found</span>
          </div>
        ) : (
          <div className="space-y-1" key={animKey}>
            {filtered.map((clip, index) => {
              const appC = getAppColor(clip.source_app)
              const isSelected = index === selectedIndex

              return (
                <div
                  key={clip.id}
                  data-clip-item
                  onClick={() => handlePaste(clip.content)}
                  onMouseMove={() => { if (selectedIndex !== index) setSelectedIndex(index) }}
                  className="clip-enter relative rounded-xl cursor-pointer transition-all duration-150 overflow-hidden"
                  style={{
                    animationDelay: `${Math.min(index * 20, 200)}ms`,
                    background: isSelected
                      ? (appC ? `${appC.bg.replace('0.08', '0.18')}` : 'rgba(99,102,241,0.15)')
                      : (appC ? appC.bg : 'rgba(255,255,255,0.03)'),
                    borderWidth: 1,
                    borderStyle: 'solid',
                    borderColor: isSelected
                      ? (appC ? `${appC.border}60` : 'rgba(99,102,241,0.5)')
                      : 'rgba(255,255,255,0.05)',
                    boxShadow: isSelected
                      ? `0 0 0 1px ${appC ? appC.border + '30' : 'rgba(99,102,241,0.2)'}, inset 0 0 20px ${appC ? appC.border + '08' : 'rgba(99,102,241,0.05)'}`
                      : 'none',
                  }}
                >
                  {/* Left accent bar */}
                  {appC && (
                    <div
                      className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-xl transition-opacity duration-150"
                      style={{ background: appC.border, opacity: isSelected ? 1 : 0.35 }}
                    />
                  )}

                  <div className="pl-3 pr-3 py-2.5" style={{ paddingLeft: appC ? '14px' : '12px' }}>
                    {/* Top row: app badge + category + pin */}
                    <div className="flex items-center gap-1.5 mb-1">
                      {clip.source_app && (
                        <span
                          className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md"
                          style={{ background: appC?.bg.replace('0.08', '0.25'), color: appC?.text }}
                        >
                          {clip.source_app.charAt(0).toUpperCase()}{clip.source_app.slice(1, 8)}
                        </span>
                      )}
                      {clip.category && clip.category !== 'text' && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-white/8 text-white/35 capitalize">
                          {clip.category}
                        </span>
                      )}
                      {clip.is_pinned ? <span className="text-[9px] text-amber-400/70 ml-auto">📌</span> : null}
                    </div>

                    {/* Content */}
                    <p
                      className="text-[13px] leading-snug break-words line-clamp-2 transition-colors duration-150"
                      style={{ color: isSelected ? (appC ? appC.text : '#c7d2fe') : 'rgba(255,255,255,0.75)' }}
                    >
                      {clip.content.replace(/\s+/g, ' ').trim()}
                    </p>

                    {/* AI summary */}
                    {clip.summary && (
                      <p className="mt-1 text-[11px] text-white/35 leading-snug line-clamp-1 italic">
                        {clip.summary}
                      </p>
                    )}

                    {/* Bottom row: tags + time */}
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      {clip.ai_tags && clip.ai_tags.split(',').slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[9px] px-1.5 py-0.5 rounded-full"
                          style={{
                            background: appC ? appC.bg.replace('0.08', '0.2') : 'rgba(99,102,241,0.15)',
                            color: appC ? appC.text : '#a5b4fc',
                          }}
                        >
                          #{tag.trim()}
                        </span>
                      ))}
                      <span className="text-[10px] text-white/20 ml-auto shrink-0">
                        {formatDistanceToNow(clip.copied_at)}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="shrink-0 px-3 py-2 border-t border-white/5 flex justify-between items-center text-[10px] text-white/25 uppercase tracking-wider font-medium">
        <div className="flex gap-3">
          <span>↑↓ Navigate</span>
          <span>↵ Paste</span>
        </div>
        <span>ESC Close</span>
      </div>
    </div>
  )
}
