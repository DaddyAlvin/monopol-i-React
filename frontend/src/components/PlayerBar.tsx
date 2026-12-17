import type { PlayerInfo } from './types'
import { PLAYER_COLORS } from './boardConfig'

type PlayerBarProps = {
  players: PlayerInfo[]
  currentName: string | null
}

function PlayerBar({ players, currentName }: PlayerBarProps) {
  return (
    <section className="mp-players">
      {players.map((p, index) => {
        const isTurn = p.name === currentName
        return (
          <div key={p.name} className={`mp-player${isTurn ? ' mp-player-turn' : ''}${p.isBankrupt ? ' mp-player-out' : ''}`}>
            <div className="mp-player-head">
              <span className="mp-swatch" style={{ background: PLAYER_COLORS[index % PLAYER_COLORS.length] }} />
              <strong>{p.name}</strong>
              <span className="mp-balance">{p.balance} kr</span>
            </div>
            <div>
              Ruta {p.position}
              {isTurn ? ', har turen' : ''}
              {p.inJail ? ', i fängelse' : ''}
              {p.isBankrupt ? ', bankrutt' : ''}
            </div>
            <div>Kort: {p.cards.length > 0 ? p.cards.join(', ') : 'inga'}</div>
            <div>Fastigheter: {p.propertyNames.length > 0 ? p.propertyNames.join(', ') : 'inga'}</div>
          </div>
        )
      })}
    </section>
  )
}

export default PlayerBar