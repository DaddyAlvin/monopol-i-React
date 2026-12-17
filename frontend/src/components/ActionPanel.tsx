import type { CurrentPlayer } from './types'

// Ordningen knapparna visas i. Fastighetsåtgärder (bygga, inteckna) hanteras i PropertyPanel.
const ACTION_ORDER = [
  'ROLL_DICE',
  'ROLL_AGAIN',
  'PAY_JAIL_FINE',
  'USE_JAIL_CARD',
  'BUY_PROPERTY',
  'PAY_RENT',
  'END_TURN',
  'DECLARE_BANKRUPTCY',
]
const PROPERTY_ACTIONS = ['BUILD_HOUSE', 'BUILD_HOTEL', 'SELL_HOUSE', 'MORTGAGE', 'UNMORTGAGE']

function labelFor(action: string, current: CurrentPlayer): string {
  switch (action) {
    case 'ROLL_DICE':
      return 'Slå tärning'
    case 'ROLL_AGAIN':
      return 'Slå igen (dubbel)'
    case 'PAY_JAIL_FINE':
      return 'Betala 1 000 kr (lämna fängelse)'
    case 'USE_JAIL_CARD':
      return 'Använd frikort'
    case 'BUY_PROPERTY':
      return `Köp ${current.tileName} (${current.tilePrice ?? '?'} kr)`
    case 'PAY_RENT':
      return 'Betala hyra'
    case 'END_TURN':
      return 'Avsluta tur'
    case 'DECLARE_BANKRUPTCY':
      return 'Förklara dig bankrutt'
    default:
      // Okända åtgärder från backend visas ändå, med sitt eget namn
      return action
  }
}

function buttonClass(action: string): string {
  if (action === 'DECLARE_BANKRUPTCY') return 'mp-btn-danger'
  if (action === 'ROLL_DICE' || action === 'ROLL_AGAIN' || action === 'BUY_PROPERTY') return 'mp-btn-primary'
  return ''
}

// Förklarar vad rutan spelaren står på innebär: ledig, egen eller ägd av någon annan.
function describeTile(current: CurrentPlayer): string {
  if (current.tilePrice === null) {
    return `Du står på ${current.tileName}.`
  }
  if (current.tileOwner === null) {
    const tooPoor = current.balance < current.tilePrice ? ' Du har inte råd.' : ''
    return `${current.tileName} är ledig. Pris ${current.tilePrice} kr.${tooPoor}`
  }
  if (current.tileOwner === current.name) {
    return `Du äger ${current.tileName}.`
  }
  return `${current.tileName} ägs av ${current.tileOwner}.`
}

type ActionPanelProps = {
  current: CurrentPlayer
  actions: string[]
  lastRoll: number | null
  loading: boolean
  onAction: (action: string) => void
}

function ActionPanel({ current, actions, lastRoll, loading, onAction }: ActionPanelProps) {
  const known = ACTION_ORDER.filter((action) => actions.includes(action))
  const extra = actions.filter((action) => !ACTION_ORDER.includes(action) && !PROPERTY_ACTIONS.includes(action))
  const buttons = [...known, ...extra]

  return (
    <section className="mp-panel">
      <h2>{current.name} har turen</h2>
      <p>
        Saldo ${current.balance} kr. Senaste slag: {lastRoll ?? '-'}.
      </p>
      <p>{describeTile(current)}</p>
      {current.inJail && <p>Du sitter i fängelse.</p>}
      {current.cards.length > 0 && <p>Dina kort: {current.cards.join(', ')}</p>}

      <div className="mp-actions">
        {buttons.map((action) => (
          <button
            key={action}
            className={`mp-btn ${buttonClass(action)}`}
            disabled={loading}
            onClick={() => onAction(action)}
          >
            {labelFor(action, current)}
          </button>
        ))}
        {buttons.length === 0 && <span>Inga val just nu.</span>}
      </div>
    </section>
  )
}

export default ActionPanel