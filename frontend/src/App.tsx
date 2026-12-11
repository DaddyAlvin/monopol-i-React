import { useEffect, useState } from 'react'
import './App.css'

type LogEntry = {
  message: string
  timestamp?: string
  level?: string
}

const DEFAULT_LOGS_URL = 'http://localhost:3001/logs'

function App() {
  const [logsUrl, setLogsUrl] = useState(DEFAULT_LOGS_URL)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [loading, setLoading] = useState(false)

  async function fetchLogs() {
    setLoading(true)
    try {
      const response = await fetch(logsUrl)
      if (!response.ok) {
        throw new Error(`Backend svarade med HTTP ${response.status}`)
      }

      const data: unknown = await response.json()
      const entries = Array.isArray(data)
        ? data
        : data && typeof data === 'object' && 'logs' in data && Array.isArray(data.logs)
          ? data.logs
          : null

      if (!entries) {
        throw new Error('Backend måste returnera en array eller { "logs": [] }')
      }

      setLogs(
        entries.map((entry: unknown) => {
          if (typeof entry === 'string') return { message: entry }
          if (entry && typeof entry === 'object') {
            const value = entry as Record<string, unknown>
            return {
              message: String(value.message ?? value.msg ?? JSON.stringify(entry)),
              timestamp: typeof value.timestamp === 'string' ? value.timestamp : undefined,
              level: typeof value.level === 'string' ? value.level : undefined,
            }
          }
          return { message: String(entry) }
        }),
      )
      setError('')
      setLastUpdated(new Date())
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? `${fetchError.message}. Kontrollera att backend körs och att /logs-endpointen finns.`
          : 'Kunde inte hämta loggar från backend.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchLogs()
    const interval = window.setInterval(() => void fetchLogs(), 3001)
    return () => window.clearInterval(interval)
  }, [logsUrl])

  return (
    <main style={{ minHeight: '100vh', background: '#0b0b10', color: '#f4f1fa', padding: '48px 24px', fontFamily: 'system-ui, sans-serif' }}>
      <section style={{ maxWidth: 960, margin: '0 auto' }}>
        <p style={{ color: '#b987ff', letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: 12, fontWeight: 700 }}>Monopol · utvecklingspanel</p>
        <h1 style={{ fontSize: 'clamp(32px, 6vw, 52px)', margin: '8px 0' }}>Backend-loggar</h1>
        <p style={{ color: '#aaa6b5', marginTop: 0 }}>Se backendens loggar uppdateras automatiskt var tredje sekund.</p>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void fetchLogs()
          }}
          style={{ display: 'flex', gap: 12, margin: '28px 0 18px', flexWrap: 'wrap' }}
        >
          <label htmlFor="logs-url" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)' }}>Backendens logg-URL</label>
          <input
            id="logs-url"
            value={logsUrl}
            onChange={(event) => setLogsUrl(event.target.value)}
            style={{ flex: '1 1 320px', minWidth: 0, padding: '12px 14px', borderRadius: 8, border: '1px solid #393342', background: '#15131b', color: '#f4f1fa', font: 'inherit' }}
          />
          <button type="submit" disabled={loading} style={{ padding: '12px 20px', border: 0, borderRadius: 8, background: '#8b3dff', color: 'white', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
            {loading ? 'Hämtar…' : 'Uppdatera'}
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#aaa6b5', fontSize: 13, marginBottom: 10 }}>
          <span>{logs.length} loggrader</span>
          <span>{lastUpdated ? `Senast hämtad ${lastUpdated.toLocaleTimeString('sv-SE')}` : 'Väntar på backend'}</span>
        </div>

        <div aria-live="polite" style={{ minHeight: 280, maxHeight: '60vh', overflow: 'auto', border: '1px solid #302b39', borderRadius: 12, background: '#111016', padding: 16 }}>
          {error ? (
            <p style={{ color: '#ff9b9b', margin: 0 }}>{error}</p>
          ) : logs.length === 0 ? (
            <p style={{ color: '#888391', margin: 0 }}>Inga loggar att visa ännu.</p>
          ) : (
            <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {logs.map((log, index) => (
                <li key={`${log.timestamp ?? 'log'}-${index}`} style={{ display: 'flex', gap: 12, borderBottom: '1px solid #24212b', padding: '11px 0', fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: 13, overflowWrap: 'anywhere' }}>
                  <span style={{ color: '#a78bc9', whiteSpace: 'nowrap' }}>{log.timestamp ?? '—'}</span>
                  {log.level && <strong style={{ color: '#c6a5ff', minWidth: 48 }}>{log.level}</strong>}
                  <span>{log.message}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <p style={{ color: '#77727f', fontSize: 12, lineHeight: 1.6 }}>
          Backenden behöver exponera <code>GET /logs</code> och tillåta anrop från frontend (CORS). Svaret kan vara en array av loggar eller <code>{'{ "logs": [] }'}</code>.
        </p>
      </section>
    </main>
  )
}

export default App
