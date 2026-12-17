import { useCallback, useEffect, useState } from 'react'
import type { GameState, TradeSide } from './types'

const API_BASE = 'http://localhost:3001'

// Fyller i fält som en äldre backend kan sakna, så att gränssnittet inte kraschar.
function normalize(data: GameState): GameState {
  return {
    ...data,
    players: (data.players ?? []).map((p) => ({
      ...p,
      cards: p.cards ?? [],
      propertyNames: p.propertyNames ?? [],
      jailCards: p.jailCards ?? 0,
      properties: p.properties ?? [],
    })),
    tiles: data.tiles ?? [],
    pendingTrade: data.pendingTrade ?? null,
    availableActions: data.availableActions ?? [],
    logs: data.logs ?? [],
    currentPlayer: data.currentPlayer
      ? {
          ...data.currentPlayer,
          cards: data.currentPlayer.cards ?? [],
          tileOwner: data.currentPlayer.tileOwner ?? null,
          properties: data.currentPlayer.properties ?? [],
        }
      : null,
  }
}

export function useGame() {
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchGameState = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/game`)
      if (!response.ok) {
        throw new Error(`Backend svarade med HTTP ${response.status}`)
      }
      const data: GameState = await response.json()
      setGameState(normalize(data))
      setError('')
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? `${fetchError.message}. Kontrollera att backend körs på port 3001.`
          : 'Kunde inte hämta speldata från backend.',
      )
    }
  }, [])

  async function startGame(playerNames: string[], startingBalance: number) {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ players: playerNames, startingBalance }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error ?? `Kunde inte starta spelet (HTTP ${response.status})`)
      }
      setGameState(normalize(data))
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
      setGameState(normalize(data))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ett fel uppstod')
    } finally {
      setLoading(false)
    }
  }

  // Föreslår ett byte. Returnerar true om servern godkände förslaget.
  async function proposeTrade(to: string, give: TradeSide, get: TradeSide): Promise<boolean> {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/game/trade/propose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, give, get }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error ?? `Bytet misslyckades (HTTP ${response.status})`)
      }
      setGameState(normalize(data))
      setError('')
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ett fel uppstod')
      return false
    } finally {
      setLoading(false)
    }
  }

  async function resetToLobby() {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/game/reset`, { method: 'POST' })
      const updated: GameState = await response.json()
      setGameState(normalize(updated))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ett fel uppstod')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchGameState()
    const interval = window.setInterval(() => void fetchGameState(), 3000)
    return () => window.clearInterval(interval)
  }, [fetchGameState])

  return { gameState, error, loading, fetchGameState, startGame, sendAction, proposeTrade, resetToLobby }
}