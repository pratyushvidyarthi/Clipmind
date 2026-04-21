import { useEffect, useRef } from 'react'
import { useClips } from '../hooks/useClips.js'
import { useSearch } from '../hooks/useSearch.js'
import { useOllama } from '../hooks/useOllama.js'
import SearchBar from '../components/SearchBar.jsx'
import ClipList from '../components/ClipList.jsx'

export default function Dashboard({ onShowOllamaSetup }) {
  const { clips, loading, togglePin, deleteClip, clearAll, enrichPending } = useClips()
  const { query, setQuery, activeCategory, setActiveCategory, activeApp, setActiveApp, filtered } = useSearch(clips)
  const apps = [...new Set(clips.map((c) => c.source_app).filter(Boolean))]
  const { ollamaAvailable } = useOllama()
  const didEnrich = useRef(false)

  useEffect(() => {
    if (ollamaAvailable && !loading && !didEnrich.current) {
      didEnrich.current = true
      enrichPending()
    }
  }, [ollamaAvailable, loading])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-white/30">
        <span>Loading clips...</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 pt-4 pb-0">
        <h1 className="text-lg font-bold text-white tracking-tight">ClipMind</h1>
        <div className="flex items-center gap-2">
          {ollamaAvailable === false && (
            <button
              onClick={onShowOllamaSetup}
              className="text-xs text-yellow-400/70 hover:text-yellow-400 transition-colors"
              title="Enable AI features"
            >
              ⚡ Enable AI
            </button>
          )}
          {ollamaAvailable === true && (
            <span className="text-xs text-green-400/60">AI Active</span>
          )}
          <button
            onClick={clearAll}
            className="text-xs text-white/30 hover:text-white/60 transition-colors"
            title="Clear unpinned clips"
          >
            Clear
          </button>
        </div>
      </div>

      <SearchBar
        query={query}
        onQueryChange={setQuery}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        activeApp={activeApp}
        onAppChange={setActiveApp}
        apps={apps}
      />

      <ClipList clips={filtered} onTogglePin={togglePin} onDelete={deleteClip} />

      <div className="px-4 py-2 border-t border-white/5 text-xs text-white/20 flex justify-between">
        <span>{clips.length} clips</span>
        <span>⌘⇧V to toggle</span>
      </div>
    </div>
  )
}
