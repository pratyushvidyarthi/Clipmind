import { useState, useDeferredValue } from 'react'

export function useSearch(clips) {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [activeApp, setActiveApp] = useState('all')
  const deferred = useDeferredValue(query)

  const filtered = clips.filter((clip) => {
    const matchesCategory = activeCategory === 'all' || clip.category === activeCategory
    const matchesApp = activeApp === 'all' || clip.source_app === activeApp
    if (!deferred) return matchesCategory && matchesApp
    const q = deferred.toLowerCase()
    const matchesQuery =
      clip.content.toLowerCase().includes(q) ||
      (clip.summary && clip.summary.toLowerCase().includes(q)) ||
      (clip.ai_tags && clip.ai_tags.toLowerCase().includes(q))
    return matchesCategory && matchesApp && matchesQuery
  })

  return { query, setQuery, activeCategory, setActiveCategory, activeApp, setActiveApp, filtered }
}
