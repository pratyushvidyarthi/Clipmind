import { useState, useEffect } from 'react'
import { isOllamaAvailable } from '../utils/ollama.js'

export default function OllamaSetup({ onDismiss, autoStart = false }) {
  const [setupState, setSetupState] = useState('idle') // idle, installing, pulling, done, error
  const [statusMessage, setStatusMessage] = useState('Ollama enables powerful AI features locally securely.')
  const [errorDetails, setErrorDetails] = useState(null)

  useEffect(() => {
    if (autoStart) startSetup()
  }, [])

  useEffect(() => {
    if (window.clipmind?.onOllamaSetupProgress) {
      window.clipmind.onOllamaSetupProgress((data) => {
        setSetupState(data.step)
        setStatusMessage(data.message)
      })
    }
  }, [])

  const startSetup = async () => {
    setSetupState('installing')
    setErrorDetails(null)
    try {
      // First check if it's already installed and running
      const ok = await isOllamaAvailable()
      if (ok) {
        setSetupState('done')
        setStatusMessage('Ollama is already running and ready!')
        return
      }

      await window.clipmind.setupOllama()
      setSetupState('done')
    } catch (err) {
      setSetupState('error')
      setStatusMessage('Something went wrong during setup.')
      setErrorDetails(err.toString())
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-[#1e1e2e] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Automated AI Setup</h2>
          {setupState !== 'installing' && setupState !== 'pulling' && (
            <button onClick={onDismiss} className="text-white/40 hover:text-white/70 text-sm">Close</button>
          )}
        </div>

        <div className="space-y-4 mb-6 text-sm">
          {setupState === 'idle' && (
            <>
              <p className="text-white/60">
                {statusMessage}
              </p>
              <p className="text-white/50 italic">
                Note: Standard macOS permission may be required to place the binaries in your system folders.
              </p>
            </>
          )}

          {(setupState === 'installing' || setupState === 'pulling') && (
            <div className="flex flex-col items-center justify-center p-4 space-y-4">
              <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              <p className="text-white/80 font-medium text-center">{statusMessage}</p>
            </div>
          )}

          {setupState === 'done' && (
            <div className="flex flex-col items-center justify-center p-4 space-y-2">
              <div className="w-12 h-12 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-2">
                ✓
              </div>
              <p className="text-white font-medium">Setup Complete!</p>
              <p className="text-white/60 text-center">{statusMessage}</p>
            </div>
          )}

          {setupState === 'error' && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <p className="text-red-400 font-medium mb-1">Installation Failed</p>
              <p className="text-white/60 text-xs mb-2">{statusMessage}</p>
              {errorDetails && (
                <div className="bg-black/50 p-2 rounded text-[10px] text-red-300 font-mono overflow-auto max-h-32">
                  {errorDetails}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-white/10">
          {(setupState === 'idle' || setupState === 'error') && (
            <button
              onClick={startSetup}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {setupState === 'error' ? 'Try Again' : 'Install Everything Automatically'}
            </button>
          )}
          {setupState === 'done' && (
            <button
              onClick={onDismiss}
              className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-medium transition-colors w-full"
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
