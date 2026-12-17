import type { PendingTrade } from './types'

function sideText(side: PendingTrade['give']): string {
  const parts = side.properties.map((p) => p.name)
  if (side.money > 0) parts.push(`${side.money} kr`)
  if (side.jailCards > 0) parts.push(`${side.jailCards} frikort`)
  return parts.length > 0 ? parts.join(', ') : 'ingenting'
}

type TradeOfferProps = {
  trade: PendingTrade
}

// Visar bytesförslaget som väntar på svar. Knapparna för att svara finns i ActionPanel.
function TradeOffer({ trade }: TradeOfferProps) {
  return (
    <section className="mp-panel">
      <h2>Bytesförslag</h2>
      <p>
        {trade.from} ger: {sideText(trade.give)}
      </p>
      <p>
        {trade.to} ger: {sideText(trade.get)}
      </p>
      <p>{trade.to} ska svara på förslaget.</p>
    </section>
  )
}

export default TradeOffer