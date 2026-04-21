import { useState, useEffect } from 'react'
import Dashboard from './pages/Dashboard.jsx'
import Stats from './pages/Stats.jsx'
import QuickPaste from './pages/QuickPaste.jsx'
import OllamaSetup from './components/OllamaSetup.jsx'

export default function App() {
  const [tab, setTab] = useState('clips')
  const [showOllamaSetup, setShowOllamaSetup] = useState(false)
  const [ollamaAutoStart, setOllamaAutoStart] = useState(false)
  const isQuickPaste = window.location.hash === '#quick-paste'

  useEffect(() => {
    window.clipmind?.onShouldSetupOllama?.(() => {
      setOllamaAutoStart(true)
      setShowOllamaSetup(true)
    })
  }, [])

  if (isQuickPaste) {
    return <QuickPaste />
  }

  return (
    <div className="flex flex-col h-screen bg-[#1e1e2e] text-white overflow-hidden">
      <nav className="flex gap-1 px-4 pt-3 pb-0 shrink-0 pl-[80px]">
        {['clips', 'stats'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-t-lg text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/70'
            }`}
          >
            {t === 'clips' ? '📋 Clips' : '📊 Stats'}
          </button>
        ))}
      </nav>

      <div className="flex-1 flex flex-col overflow-hidden border-t border-white/10">
        {tab === 'clips' && <Dashboard onShowOllamaSetup={() => setShowOllamaSetup(true)} />}
        {tab === 'stats' && <Stats />}
      </div>

      {showOllamaSetup && (
        <OllamaSetup
          autoStart={ollamaAutoStart}
          onDismiss={() => { setShowOllamaSetup(false); setOllamaAutoStart(false) }}
        />
      )}
    </div>
  )
}
