import { useEffect, useState } from 'react'

type LogEntry = {
  message: string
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
    tileOwner: string | null
    inJail: boolean
    hasJailCard: boolean
    cards: string[]
    properties: OwnedProperty[]
  } | null
  players: {
    name: string
    balance: number
    position: number
    inJail: boolean
    isBankrupt: boolean
    cards: string[]
    propertyNames: string[]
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
    <main>
      <h1>Monopol</h1>
      <h2>{gameState?.started ? 'Spelkontroll och loggar' : 'Ny spelomgång'}</h2>

      {gameState?.started && (
        <button onClick={() => void resetToLobby()} disabled={loading}>
          Avsluta / Lobby
        </button>
      )}

      {error && <p>Fel: {error}</p>}

      {/* Vy 1: lobby (när inget spel är igång) */}
      {gameState && !gameState.started && (
        <form onSubmit={(e) => void startGame(e)}>
          <h2>Ställ in spelare och regler</h2>
          <p>Lägg till 2-6 spelare och välj startkapital för att starta matchen på servern.</p>

          {playerNames.map((name, index) => (
            <div key={index}>
              <label>
                Spelare {index + 1}:{' '}
                <input
                  type="text"
                  value={name}
                  placeholder={`Namn på spelare ${index + 1}`}
                  onChange={(e) => updatePlayerName(index, e.target.value)}
                  required
                />
              </label>
              {playerNames.length > 2 && (
                <button type="button" onClick={() => removePlayerSlot(index)}>
                  Ta bort
                </button>
              )}
            </div>
          ))}

          {playerNames.length < 6 && (
            <p>
              <button type="button" onClick={addPlayerSlot}>
                Lägg till spelare
              </button>
            </p>
          )}

          <p>
            <label>
              Startkapital per spelare ($):{' '}
              <input
                type="number"
                min={100}
                step={100}
                value={startingBalance}
                onChange={(e) => setStartingBalance(Number(e.target.value))}
              />
            </label>
          </p>

          <button type="submit" disabled={loading}>
            {loading ? 'Startar spel...' : 'Starta Monopol'}
          </button>
        </form>
      )}

      {/* Vy 2: aktivt spel */}
      {gameState?.started && (
        <>
          <hr />

          <h2>Spelare</h2>
          <ul>
            {gameState.players.map((p) => {
              const isTurn = p.name === current?.name
              return (
                <li key={p.name}>
                  <div>
                    <strong>{p.name}</strong>
                    {isTurn ? ' (har turen)' : ''} - ${p.balance}
                  </div>
                  <div>
                    Ruta: {p.position}
                    {p.inJail ? ', i fängelse' : ''}
                    {p.isBankrupt ? ', bankrutt' : ''}
                  </div>
                  <div>Kort: {p.cards.length > 0 ? p.cards.join(', ') : 'inga'}</div>
                  <div>Fastigheter: {p.propertyNames.length > 0 ? p.propertyNames.join(', ') : 'inga'}</div>
                </li>
              )
            })}
          </ul>

          {/* Aktiva spelarval */}
          {current && !gameState.isGameOver && (
            <>
              <hr />

              <h2>Nuvarande tur: {current.name}</h2>
              <p>Saldo: ${current.balance}</p>
              <p>
                Står på: {current.tileName} (senaste slag: {gameState.lastRoll ?? '-'})
              </p>
              {current.tilePrice !== null && (
                <p>
                  {current.tileOwner
                    ? `Rutan ägs av ${current.tileOwner}.`
                    : `Ingen äger rutan (pris $${current.tilePrice}).`}
                </p>
              )}
              <p>Kort: {current.cards.length > 0 ? current.cards.join(', ') : 'inga'}</p>

              <div>
                {actions.includes('ROLL_DICE') && (
                  <button onClick={() => void sendAction('ROLL_DICE')} disabled={loading}>
                    Slå tärning
                  </button>
                )}

                {actions.includes('ROLL_AGAIN') && (
                  <button onClick={() => void sendAction('ROLL_AGAIN')} disabled={loading}>
                    Slå igen (dubbel)
                  </button>
                )}

                {actions.includes('PAY_JAIL_FINE') && (
                  <button onClick={() => void sendAction('PAY_JAIL_FINE')} disabled={loading}>
                    Betala $50 (lämna fängelse)
                  </button>
                )}

                {actions.includes('USE_JAIL_CARD') && (
                  <button onClick={() => void sendAction('USE_JAIL_CARD')} disabled={loading}>
                    Använd frikort
                  </button>
                )}

                {actions.includes('BUY_PROPERTY') && (
                  <button onClick={() => void sendAction('BUY_PROPERTY')} disabled={loading}>
                    Köp {current.tileName} (${current.tilePrice})
                  </button>
                )}

                {actions.includes('DECLARE_BANKRUPTCY') && (
                  <button onClick={() => void sendAction('DECLARE_BANKRUPTCY')} disabled={loading}>
                    Förklara dig bankrutt
                  </button>
                )}

                {actions.includes('END_TURN') && (
                  <button onClick={() => void sendAction('END_TURN')} disabled={loading}>
                    Avsluta tur
                  </button>
                )}
              </div>

              {/* Spelarens ägda fastigheter */}
              {current.properties.length > 0 && (
                <>
                  <h3>Dina fastigheter</h3>
                  <ul>
                    {current.properties.map((prop) => (
                      <li key={prop.id}>
                        {prop.name}
                        {prop.isMortgaged ? ' (intecknad)' : ''}
                        {prop.hasHotel ? ' - hotell' : prop.houses > 0 ? ` - ${prop.houses} hus` : ''}{' '}
                        {prop.canBuild && prop.houses < 4 && !prop.hasHotel && (
                          <button onClick={() => void sendAction('BUILD_HOUSE', prop.id)}>+ Hus</button>
                        )}
                        {prop.canBuild && prop.houses === 4 && !prop.hasHotel && (
                          <button onClick={() => void sendAction('BUILD_HOTEL', prop.id)}>+ Hotell</button>
                        )}
                        {prop.houses > 0 && (
                          <button onClick={() => void sendAction('SELL_HOUSE', prop.id)}>Sälj hus</button>
                        )}
                        {!prop.isMortgaged && prop.houses === 0 && !prop.hasHotel && (
                          <button onClick={() => void sendAction('MORTGAGE', prop.id)}>Inteckna</button>
                        )}
                        {prop.isMortgaged && (
                          <button onClick={() => void sendAction('UNMORTGAGE', prop.id)}>Lös in</button>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}

          {gameState.isGameOver && (
            <>
              <hr />
              <h2>Spelet är slut. Vinnare: {gameState.winner}</h2>
            </>
          )}

          {/* Händelselogg */}
          <hr />
          <h2>Händelselogg ({logs.length} rader)</h2>
          <button onClick={() => void fetchGameState()}>Uppdatera nu</button>

          <div aria-live="polite">
            {logs.length === 0 ? (
              <p>Inga loggar att visa ännu.</p>
            ) : (
              <ul>
                {[...logs].reverse().map((log, index) => (
                  <li key={index}>
                    {log.level ? `[${log.level}] ` : ''}
                    {log.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </main>
  )
}

export default App