import { useState } from 'react'

type LobbyProps = {
  loading: boolean
  onStart: (playerNames: string[], startingBalance: number) => Promise<void>
}

function Lobby({ loading, onStart }: LobbyProps) {
  const [playerNames, setPlayerNames] = useState<string[]>(['Spelare 1', 'Spelare 2'])
  const [startingBalance, setStartingBalance] = useState<number>(30000)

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

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    void onStart(playerNames, startingBalance)
  }

  return (
    <form className="mp-panel" onSubmit={handleSubmit}>
      <h2>Ny spelomgång</h2>
      <p>Lägg till 2-6 spelare och välj startkapital för att starta matchen på servern.</p>

      {playerNames.map((name, index) => (
        <div className="mp-row" key={index}>
          <label>
            Spelare {index + 1}{' '}
            <input
              type="text"
              value={name}
              placeholder={`Namn på spelare ${index + 1}`}
              onChange={(e) => updatePlayerName(index, e.target.value)}
              required
            />
          </label>
          {playerNames.length > 2 && (
            <button type="button" className="mp-btn mp-btn-small" onClick={() => removePlayerSlot(index)}>
              Ta bort
            </button>
          )}
        </div>
      ))}

      {playerNames.length < 6 && (
        <p>
          <button type="button" className="mp-btn" onClick={addPlayerSlot}>
            Lägg till spelare
          </button>
        </p>
      )}

      <p>
        <label>
          Startkapital per spelare (kr){' '}
          <input
            type="number"
            min={100}
            step={100}
            value={startingBalance}
            onChange={(e) => setStartingBalance(Number(e.target.value))}
          />
        </label>
      </p>

      <button type="submit" className="mp-btn mp-btn-primary" disabled={loading}>
        {loading ? 'Startar spel...' : 'Starta Monopol'}
      </button>
    </form>
  )
}

export default Lobby