import { useState, useEffect } from 'react'
import { isOllamaAvailable } from '../utils/ollama.js'

export function useOllama() {
  const [available, setAvailable] = useState(null)

  useEffect(() => {
    isOllamaAvailable().then(setAvailable)
    const interval = setInterval(() => isOllamaAvailable().then(setAvailable), 30000)
    return () => clearInterval(interval)
  }, [])

  return { ollamaAvailable: available }
}
