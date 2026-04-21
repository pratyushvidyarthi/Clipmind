import { useState, useEffect, useCallback } from 'react'
import { categorize } from '../utils/categorizer.js'
import { isSensitive } from '../utils/sensitive.js'
import { isOllamaAvailable, summarize, generateTags } from '../utils/ollama.js'

export function useClips() {
  const [clips, setClips] = useState([])
  const [loading, setLoading] = useState(true)

  const loadClips = useCallback(async () => {
    const data = await window.clipmind.getAllClips()
    setClips(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    loadClips()
  }, [loadClips])

  useEffect(() => {
    window.clipmind.onNewClip(async (text, sourceApp) => {
      const category = categorize(text)
      const sensitive = isSensitive(text) ? 1 : 0

      const { id, is_duplicate: isDuplicate } = await window.clipmind.insertClip({
        content: text,
        content_type: 'text',
        category,
        is_sensitive: sensitive,
        source_app: sourceApp ?? null,
      })

      if (isDuplicate) {
        // Bump existing clip to the top with fresh timestamp
        setClips((prev) => {
          const updated = prev.map((c) =>
            c.id === id ? { ...c, copied_at: new Date().toISOString() } : c
          )
          return [
            ...updated.filter((c) => c.id === id),
            ...updated.filter((c) => c.id !== id),
          ].slice(0, 500)
        })
        return
      }

      setClips((prev) => {
        const newClip = {
          id,
          content: text,
          content_type: 'text',
          category,
          is_sensitive: sensitive,
          is_pinned: 0,
          source_app: sourceApp ?? null,
          copied_at: new Date().toISOString(),
        }
        return [newClip, ...prev].slice(0, 500)
      })

      if (text.length > 60) {
        isOllamaAvailable().then(async (available) => {
          if (!available) return
          const [summary, ai_tags] = await Promise.all([summarize(text), generateTags(text)])
          if (summary || ai_tags) {
            await window.clipmind.updateClipAI(id, { summary, ai_tags })
            setClips((prev) => prev.map((c) => (c.id === id ? { ...c, summary, ai_tags } : c)))
          }
        })
      }
    })
  }, [])

  const togglePin = useCallback(async (id) => {
    await window.clipmind.togglePin(id)
    setClips((prev) =>
      prev.map((c) => (c.id === id ? { ...c, is_pinned: c.is_pinned ? 0 : 1 } : c))
        .sort((a, b) => b.is_pinned - a.is_pinned || new Date(b.copied_at) - new Date(a.copied_at))
    )
  }, [])

  const deleteClip = useCallback(async (id) => {
    await window.clipmind.deleteClip(id)
    setClips((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const clearAll = useCallback(async () => {
    await window.clipmind.clearAll()
    setClips((prev) => prev.filter((c) => c.is_pinned))
  }, [])

  const enrichPending = useCallback(async () => {
    const all = await window.clipmind.getAllClips()
    const pending = all.filter((c) => !c.summary && !c.ai_tags && c.content.length > 60)
    for (const clip of pending) {
      const [summary, ai_tags] = await Promise.all([summarize(clip.content), generateTags(clip.content)])
      if (summary || ai_tags) {
        await window.clipmind.updateClipAI(clip.id, { summary, ai_tags })
        setClips((prev) => prev.map((c) => (c.id === clip.id ? { ...c, summary, ai_tags } : c)))
      }
    }
  }, [])

  return { clips, loading, togglePin, deleteClip, clearAll, reload: loadClips, enrichPending }
}
