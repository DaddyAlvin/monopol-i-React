import { useState } from 'react'
import type { PlayerInfo, TradeSide } from './types'

type TradePanelProps = {
  players: PlayerInfo[]
  currentName: string
  loading: boolean
  onPropose: (to: string, give: TradeSide, get: TradeSide) => Promise<boolean>
  onClose: () => void
}

function toggle(list: number[], id: number): number[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

function clamp(value: number, max: number): number {
  return Math.max(0, Math.min(max, Math.floor(value || 0)))
}

type OfferColumnProps = {
  title: string
  player: PlayerInfo
  properties: number[]
  money: number
  cards: number
  onToggleProperty: (id: number) => void
  onMoney: (value: number) => void
  onCards: (value: number) => void
}

// En kolumn i bytesformuläret: fastigheter, pengar och frikort som en spelare ger.
function OfferColumn({ title, player, properties, money, cards, onToggleProperty, onMoney, onCards }: OfferColumnProps) {
  return (
    <div>
      <h3>{title}</h3>
      {player.properties.length === 0 && <p>Inga fastigheter.</p>}
      {player.properties.map((prop) => (
        <label key={prop.id} className={`mp-check${prop.tradeable ? '' : ' mp-check-disabled'}`}>
          <input
            type="checkbox"
            checked={properties.includes(prop.id)}
            disabled={!prop.tradeable}
            onChange={() => onToggleProperty(prop.id)}
          />{' '}
          {prop.name}
          {prop.isMortgaged ? ' (intecknad)' : ''}
          {prop.tradeable ? '' : ' (byggnader i gruppen)'}
        </label>
      ))}
      <label className="mp-field">
        Pengar (kr, max {player.balance}){' '}
        <input
          type="number"
          min={0}
          max={player.balance}
          value={money}
          onChange={(e) => onMoney(clamp(Number(e.target.value), player.balance))}
        />
      </label>
      {player.jailCards > 0 && (
        <label className="mp-field">
          Frikort (max {player.jailCards}){' '}
          <input
            type="number"
            min={0}
            max={player.jailCards}
            value={cards}
            onChange={(e) => onCards(clamp(Number(e.target.value), player.jailCards))}
          />
        </label>
      )}
    </div>
  )
}

function TradePanel({ players, currentName, loading, onPropose, onClose }: TradePanelProps) {
  const me = players.find((p) => p.name === currentName)
  const partners = players.filter((p) => p.name !== currentName && !p.isBankrupt)

  const [partnerName, setPartnerName] = useState(partners[0]?.name ?? '')
  const [giveProps, setGiveProps] = useState<number[]>([])
  const [giveMoney, setGiveMoney] = useState(0)
  const [giveCards, setGiveCards] = useState(0)
  const [getProps, setGetProps] = useState<number[]>([])
  const [getMoney, setGetMoney] = useState(0)
  const [getCards, setGetCards] = useState(0)

  const partner = partners.find((p) => p.name === partnerName)
  if (!me || !partner) {
    return null
  }

  function changePartner(name: string) {
    setPartnerName(name)
    setGetProps([])
    setGetMoney(0)
    setGetCards(0)
  }

  const isEmpty =
    giveProps.length === 0 && giveMoney === 0 && giveCards === 0 && getProps.length === 0 && getMoney === 0 && getCards === 0

  async function submit() {
    const ok = await onPropose(
      partnerName,
      { propertyIds: giveProps, money: giveMoney, jailCards: giveCards },
      { propertyIds: getProps, money: getMoney, jailCards: getCards },
    )
    if (ok) {
      onClose()
    }
  }

  return (
    <section className="mp-panel">
      <h2>Föreslå byte</h2>
      <label>
        Byt med{' '}
        <select value={partnerName} onChange={(e) => changePartner(e.target.value)}>
          {partners.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <div className="mp-trade-columns">
        <OfferColumn
          title={`${me.name} ger`}
          player={me}
          properties={giveProps}
          money={giveMoney}
          cards={giveCards}
          onToggleProperty={(id) => setGiveProps((prev) => toggle(prev, id))}
          onMoney={setGiveMoney}
          onCards={setGiveCards}
        />
        <OfferColumn
          title={`${partner.name} ger`}
          player={partner}
          properties={getProps}
          money={getMoney}
          cards={getCards}
          onToggleProperty={(id) => setGetProps((prev) => toggle(prev, id))}
          onMoney={setGetMoney}
          onCards={setGetCards}
        />
      </div>

      <div className="mp-actions">
        <button className="mp-btn mp-btn-primary" disabled={loading || isEmpty} onClick={() => void submit()}>
          Skicka förslag
        </button>
        <button className="mp-btn" onClick={onClose}>
          Avbryt
        </button>
      </div>
    </section>
  )
}

export default TradePanel