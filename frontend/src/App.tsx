import './game.css'
import { useGame } from './components/useGame.ts'
import Lobby from './components/Lobby.tsx'
import PlayerBar from './components/PlayerBar.tsx'
import Board from './components/Board.tsx'
import ActionPanel from './components/ActionPanel.tsx'
import PropertyPanel from './components/PropertyPanel.tsx'
import Log from './components/Log.tsx'

function App() {
  const { gameState, error, loading, fetchGameState, startGame, sendAction, resetToLobby } = useGame()

  const current = gameState?.currentPlayer ?? null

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
                <ActionPanel
                  current={current}
                  actions={gameState.availableActions}
                  lastRoll={gameState.lastRoll}
                  loading={loading}
                  onAction={(action) => void sendAction(action)}
                />
                <PropertyPanel
                  properties={current.properties}
                  loading={loading}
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
