import { useState } from 'react'
import './game.css'
import { useGame } from './components/useGame'
import Lobby from './components/Lobby'
import PlayerBar from './components/PlayerBar'
import Board from './components/Board'
import ActionPanel from './components/ActionPanel'
import PropertyPanel from './components/PropertyPanel'
import TradePanel from './components/TradePanel.tsx'
import TradeOffer from './components/TradeOffer.tsx'
import Log from './components/Log'

function App() {
  const { gameState, error, loading, fetchGameState, startGame, sendAction, proposeTrade, resetToLobby } = useGame()
  const [tradeOpen, setTradeOpen] = useState(false)

  const current = gameState?.currentPlayer ?? null
  const pendingTrade = gameState?.pendingTrade ?? null

  // "Föreslå byte" öppnar formuläret här i frontend, alla andra val skickas till servern
  function handleAction(action: string) {
    if (action === 'PROPOSE_TRADE') {
      setTradeOpen(true)
      return
    }
    void sendAction(action)
  }

  return (
    <main className="mp-app">
      <header className="mp-header">
        <h1>Monopol</h1>
        {gameState?.started && (
          <button className="mp-btn" onClick={() => void resetToLobby()} disabled={loading}>
            Avsluta / Lobby
          </button>
        )}
      </header>

      {error && (
        <p className="mp-error" role="alert">
          Fel: {error}
        </p>
      )}

      {gameState && !gameState.started && <Lobby loading={loading} onStart={startGame} />}

      {gameState?.started && (
        <>
          <PlayerBar players={gameState.players} currentName={current?.name ?? null} />

          <Board
            players={gameState.players}
            tiles={gameState.tiles}
            focusPosition={current?.position ?? 0}
            currentName={current?.name ?? null}
          />

          {gameState.isGameOver ? (
            <section className="mp-panel">
              <h2>Spelet är slut. Vinnare: {gameState.winner}</h2>
            </section>
          ) : (
            current && (
              <>
                {pendingTrade && <TradeOffer trade={pendingTrade} />}

                <ActionPanel
                  current={current}
                  actions={gameState.availableActions}
                  lastRoll={gameState.lastRoll}
                  loading={loading}
                  onAction={handleAction}
                />

                {tradeOpen && !pendingTrade && (
                  <TradePanel
                    players={gameState.players}
                    currentName={current.name}
                    loading={loading}
                    onPropose={proposeTrade}
                    onClose={() => setTradeOpen(false)}
                  />
                )}

                <PropertyPanel
                  properties={current.properties}
                  loading={loading || pendingTrade !== null}
                  onAction={(action, propertyId) => void sendAction(action, propertyId)}
                />
              </>
            )
          )}

          <Log logs={gameState.logs} onRefresh={() => void fetchGameState()} />
        </>
      )}
    </main>
  )
}

export default App