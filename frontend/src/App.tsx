import { useEffect, useState } from 'react'
import './App.css'

type LogEntry = {
  message: string
  timestamp?: string
  level?: string
}

type OwnedProperty = {
  id: number
  name: string
  isMortgaged: boolean
  houses: number
  hasHotel: boolean
  canBuild: boolean
}

type GameState = {
  started: boolean
  phase: string | null
  isGameOver: boolean
  winner: string | null
  lastRoll: number | null
  currentPlayer: {
    name: string
    balance: number
    position: number
    tileName: string
    tilePrice: number | null
    inJail: boolean
    hasJailCard: boolean
    properties: OwnedProperty[]
  } | null
  players: {
    name: string
    balance: number
    position: number
    inJail: boolean
    isBankrupt: boolean
  }[]
  availableActions: string[]
  logs: LogEntry[]
}

const API_BASE = 'http://localhost:3001'

function App() {
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Lobby-state
  const [playerNames, setPlayerNames] = useState<string[]>(['Alvin', 'Spelare 2'])
  const [startingBalance, setStartingBalance] = useState<number>(1500)

  async function fetchGameState() {
    try {
      const response = await fetch(`${API_BASE}/api/game`)
      if (!response.ok) {
        throw new Error(`Backend svarade med HTTP ${response.status}`)
      }
      const data: GameState = await response.json()
      setGameState(data)
      setError('')
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? `${fetchError.message}. Kontrollera att backend körs på port 3001.`
          : 'Kunde inte hämta speldata från backend.',
      )
    }
  }

  async function startGame(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          players: playerNames,
          startingBalance,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error ?? `Kunde inte starta spelet (HTTP ${response.status})`)
      }
      setGameState(data)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ett fel uppstod vid start')
    } finally {
      setLoading(false)
    }
  }

  async function sendAction(action: string, propertyId?: number) {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/game/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, propertyId }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error ?? `Åtgärd misslyckades (HTTP ${response.status})`)
      }
      setGameState(data)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ett fel uppstod')
    } finally {
      setLoading(false)
    }
  }

  async function resetToLobby() {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/game/reset`, { method: 'POST' })
      const updated: GameState = await response.json()
      setGameState(updated)
      setError('')
    } finally {
      setLoading(false)
    }
  }

  function updatePlayerName(index: number, value: string) {
    setPlayerNames((prev) => prev.map((name, i) => (i === index ? value : name)))
  }

  function addPlayerSlot() {
    if (playerNames.length < 6) {
      setPlayerNames((prev) => [...prev, `Spelare ${prev.length + 1}`])
    }
  }

  function removePlayerSlot(index: number) {
    if (playerNames.length > 2) {
      setPlayerNames((prev) => prev.filter((_, i) => i !== index))
    }
  }

  useEffect(() => {
    void fetchGameState()
    const interval = window.setInterval(() => void fetchGameState(), 3000)
    return () => window.clearInterval(interval)
  }, [])

  const current = gameState?.currentPlayer
  const actions = gameState?.availableActions ?? []
  const logs = gameState?.logs ?? []

  return (
    <main style={{ minHeight: '100vh', background: '#0b0b10', color: '#f4f1fa', padding: '48px 24px', fontFamily: 'system-ui, sans-serif' }}>
      <section style={{ maxWidth: 960, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <p style={{ color: '#b987ff', letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: 12, fontWeight: 700, margin: 0 }}>
              Monopol · Interaktiv panel
            </p>
            <h1 style={{ fontSize: 'clamp(28px, 5vw, 44px)', margin: '6px 0' }}>
              {gameState?.started ? 'Spelkontroll & Loggar' : 'Ny spelomgång'}
            </h1>
          </div>

          {gameState?.started && (
            <button
              onClick={() => void resetToLobby()}
              disabled={loading}
              style={secondaryBtnStyle}
            >
              Avsluta / Lobby
            </button>
          )}
        </div>

        {error && (
          <div style={{ marginTop: 16, padding: 14, borderRadius: 8, background: '#2b1418', border: '1px solid #a82c2c', color: '#ff9b9b' }}>
            {error}
          </div>
        )}

        {/* --- VY 1: LOBBY (när inget spel är igång) --- */}
        {gameState && !gameState.started && (
          <form onSubmit={(e) => void startGame(e)} style={{ marginTop: 24, padding: 24, borderRadius: 12, border: '1px solid #302b39', background: '#15131b' }}>
            <h2 style={{ marginTop: 0, fontSize: 20 }}>Ställ in spelare & regler</h2>
            <p style={{ color: '#aaa6b5', fontSize: 14, marginTop: 4 }}>
              Lägg till 2–6 spelare och välj startkapital för att dra igång matchen på servern.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
              {playerNames.map((name, index) => (
                <div key={index} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ color: '#a78bc9', width: 24, fontWeight: 700 }}>{index + 1}.</span>
                  <input
                    type="text"
                    value={name}
                    placeholder={`Namn på spelare ${index + 1}`}
                    onChange={(e) => updatePlayerName(index, e.target.value)}
                    required
                    style={inputStyle}
                  />
                  {playerNames.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removePlayerSlot(index)}
                      style={smallBtnStyle}
                    >
                      Ta bort
                    </button>
                  )}
                </div>
              ))}
            </div>

            {playerNames.length < 6 && (
              <button
                type="button"
                onClick={addPlayerSlot}
                style={{ ...secondaryBtnStyle, marginTop: 12, fontSize: 13, padding: '8px 14px' }}
              >
                + Lägg till spelare
              </button>
            )}

            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #2a2633' }}>
              <label style={{ display: 'block', fontSize: 13, color: '#aaa6b5', marginBottom: 6 }}>
                Startkapital per spelare ($)
              </label>
              <input
                type="number"
                min={100}
                step={100}
                value={startingBalance}
                onChange={(e) => setStartingBalance(Number(e.target.value))}
                style={{ ...inputStyle, maxWidth: 180 }}
              />
            </div>

            <div style={{ marginTop: 24 }}>
              <button type="submit" disabled={loading} style={primaryBtnStyle}>
                {loading ? 'Startar spel...' : '🚀 Starta Monopol'}
              </button>
            </div>
          </form>
        )}

        {/* --- VY 2: AKTIVT SPEL --- */}
        {gameState?.started && (
          <>
            {/* Spelaröversikt */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 20 }}>
              {gameState.players.map((p) => {
                const isTurn = p.name === current?.name
                return (
                  <div
                    key={p.name}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      border: isTurn ? '2px solid #8b3dff' : '1px solid #302b39',
                      background: '#111016',
                      opacity: p.isBankrupt ? 0.5 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                      <span>{p.name} {isTurn ? '🎲' : ''}</span>
                      <span style={{ color: p.balance < 0 ? '#ff9b9b' : '#9bffb0' }}>${p.balance}</span>
                    </div>
                    <p style={{ color: '#aaa6b5', fontSize: 13, margin: '6px 0 0' }}>
                      Ruta: {p.position} {p.inJail ? '· I fängelse' : ''} {p.isBankrupt ? '· Bankrutt' : ''}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* Aktiva spelarval */}
            {current && !gameState.isGameOver && (
              <div style={{ marginTop: 20, padding: 20, borderRadius: 12, border: '1px solid #302b39', background: '#15131b' }}>
                <p style={{ margin: '0 0 4px', color: '#aaa6b5', fontSize: 13 }}>
                  Nuvarande tur: <strong style={{ color: '#f4f1fa' }}>{current.name}</strong> · Står på:{' '}
                  <strong style={{ color: '#c6a5ff' }}>{current.tileName}</strong> (Senaste slag: {gameState.lastRoll ?? '—'})
                </p>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                  {actions.includes('ROLL_DICE') && (
                    <button onClick={() => void sendAction('ROLL_DICE')} disabled={loading} style={primaryBtnStyle}>
                      🎲 Slå tärning
                    </button>
                  )}

                  {actions.includes('ROLL_AGAIN') && (
                    <button onClick={() => void sendAction('ROLL_AGAIN')} disabled={loading} style={primaryBtnStyle}>
                      🎲 Slå igen (Dubbel!)
                    </button>
                  )}

                  {actions.includes('PAY_JAIL_FINE') && (
                    <button onClick={() => void sendAction('PAY_JAIL_FINE')} disabled={loading} style={secondaryBtnStyle}>
                      Betala $50 (lämna fängelse)
                    </button>
                  )}

                  {actions.includes('USE_JAIL_CARD') && (
                    <button onClick={() => void sendAction('USE_JAIL_CARD')} disabled={loading} style={secondaryBtnStyle}>
                      Använd frikort
                    </button>
                  )}

                  {actions.includes('BUY_PROPERTY') && (
                    <button onClick={() => void sendAction('BUY_PROPERTY')} disabled={loading} style={buyBtnStyle}>
                      🏠 Köp {current.tileName} (${current.tilePrice})
                    </button>
                  )}

                  {actions.includes('DECLARE_BANKRUPTCY') && (
                    <button onClick={() => void sendAction('DECLARE_BANKRUPTCY')} disabled={loading} style={dangerBtnStyle}>
                      Förklara dig bankrutt
                    </button>
                  )}

                  {actions.includes('END_TURN') && (
                    <button onClick={() => void sendAction('END_TURN')} disabled={loading} style={secondaryBtnStyle}>
                      Avsluta tur →
                    </button>
                  )}
                </div>

                {/* Spelarens ägda fastigheter */}
                {current.properties.length > 0 && (
                  <div style={{ marginTop: 18, borderTop: '1px solid #2a2633', paddingTop: 14 }}>
                    <p style={{ margin: '0 0 10px', fontSize: 13, color: '#aaa6b5' }}>Dina fastigheter:</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {current.properties.map((prop) => (
                        <div key={prop.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, background: '#111016', padding: '8px 12px', borderRadius: 8 }}>
                          <span style={{ fontSize: 14 }}>
                            {prop.name} {prop.isMortgaged ? '(Intecknad)' : ''} {prop.hasHotel ? '🏨' : prop.houses > 0 ? `🏠x${prop.houses}` : ''}
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {prop.canBuild && prop.houses < 4 && (
                              <button onClick={() => void sendAction('BUILD_HOUSE', prop.id)} style={smallBtnStyle}>+ Hus</button>
                            )}
                            {prop.canBuild && prop.houses === 4 && !prop.hasHotel && (
                              <button onClick={() => void sendAction('BUILD_HOTEL', prop.id)} style={smallBtnStyle}>+ Hotell</button>
                            )}
                            {prop.houses > 0 && (
                              <button onClick={() => void sendAction('SELL_HOUSE', prop.id)} style={smallBtnStyle}>Sälj hus</button>
                            )}
                            {!prop.isMortgaged && prop.houses === 0 && !prop.hasHotel && (
                              <button onClick={() => void sendAction('MORTGAGE', prop.id)} style={smallBtnStyle}>Inteckna</button>
                            )}
                            {prop.isMortgaged && (
                              <button onClick={() => void sendAction('UNMORTGAGE', prop.id)} style={smallBtnStyle}>Lös in</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {gameState.isGameOver && (
              <div style={{ marginTop: 20, padding: 20, borderRadius: 12, background: '#1e162b', border: '1px solid #8b3dff' }}>
                <h2 style={{ margin: 0 }}>Spelet är slut! Vinnare: {gameState.winner}</h2>
              </div>
            )}

            {/* Händelselogg */}
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#aaa6b5', fontSize: 13, margin: '24px 0 10px' }}>
              <span>Händelselogg ({logs.length} rader)</span>
              <button onClick={() => void fetchGameState()} style={{ background: 'none', border: 'none', color: '#b987ff', cursor: 'pointer', fontSize: 13 }}>
                Uppdatera nu
              </button>
            </div>

            <div aria-live="polite" style={{ minHeight: 240, maxHeight: '45vh', overflow: 'auto', border: '1px solid #302b39', borderRadius: 12, background: '#111016', padding: 16 }}>
              {logs.length === 0 ? (
                <p style={{ color: '#888391', margin: 0 }}>Inga loggar att visa ännu.</p>
              ) : (
                <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {[...logs].reverse().map((log, index) => (
                    <li key={`${log.timestamp ?? 'log'}-${index}`} style={{ display: 'flex', gap: 12, borderBottom: '1px solid #24212b', padding: '10px 0', fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: 13, overflowWrap: 'anywhere' }}>
                      <span style={{ color: '#a78bc9', whiteSpace: 'nowrap' }}>{log.timestamp ?? '—'}</span>
                      {log.level && <strong style={{ color: '#c6a5ff', minWidth: 48 }}>{log.level}</strong>}
                      <span>{log.message}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  )
}

const inputStyle: React.CSSProperties = { flex: 1, maxWidth: 320, padding: '10px 12px', borderRadius: 8, border: '1px solid #393342', background: '#111016', color: '#f4f1fa', font: 'inherit' }
const primaryBtnStyle: React.CSSProperties = { padding: '10px 18px', border: 0, borderRadius: 8, background: '#8b3dff', color: 'white', fontWeight: 700, cursor: 'pointer' }
const buyBtnStyle: React.CSSProperties = { padding: '10px 18px', border: 0, borderRadius: 8, background: '#228b54', color: 'white', fontWeight: 700, cursor: 'pointer' }
const secondaryBtnStyle: React.CSSProperties = { padding: '10px 18px', border: '1px solid #393342', borderRadius: 8, background: '#1e1b26', color: '#f4f1fa', fontWeight: 600, cursor: 'pointer' }
const dangerBtnStyle: React.CSSProperties = { padding: '10px 18px', border: 0, borderRadius: 8, background: '#a82c2c', color: 'white', fontWeight: 700, cursor: 'pointer' }
const smallBtnStyle: React.CSSProperties = { padding: '5px 10px', border: '1px solid #393342', borderRadius: 6, background: '#1e1b26', color: '#f4f1fa', fontSize: 12, cursor: 'pointer' }

export default App