import type { OwnedProperty } from './types'

type PropertyPanelProps = {
  properties: OwnedProperty[]
  loading: boolean
  onAction: (action: string, propertyId: number) => void
}

function PropertyPanel({ properties, loading, onAction }: PropertyPanelProps) {
  if (properties.length === 0) {
    return null
  }

  return (
    <section className="mp-panel">
      <h2>Dina fastigheter</h2>
      <ul className="mp-list">
        {properties.map((prop) => (
          <li key={prop.id} className="mp-property">
            <span>
              {prop.name}
              {prop.isMortgaged ? ' (intecknad)' : ''}
              {prop.hasHotel ? ', hotell' : prop.houses > 0 ? `, ${prop.houses} hus` : ''}
            </span>
            <span className="mp-property-actions">
              {prop.canBuild && prop.houses < 4 && !prop.hasHotel && (
                <button className="mp-btn mp-btn-small" disabled={loading} onClick={() => onAction('BUILD_HOUSE', prop.id)}>
                  Bygg hus
                </button>
              )}
              {prop.canBuild && prop.houses === 4 && !prop.hasHotel && (
                <button className="mp-btn mp-btn-small" disabled={loading} onClick={() => onAction('BUILD_HOTEL', prop.id)}>
                  Bygg hotell
                </button>
              )}
              {prop.houses > 0 && (
                <button className="mp-btn mp-btn-small" disabled={loading} onClick={() => onAction('SELL_HOUSE', prop.id)}>
                  Sälj hus
                </button>
              )}
              {!prop.isMortgaged && prop.houses === 0 && !prop.hasHotel && (
                <button className="mp-btn mp-btn-small" disabled={loading} onClick={() => onAction('MORTGAGE', prop.id)}>
                  Inteckna
                </button>
              )}
              {prop.isMortgaged && (
                <button className="mp-btn mp-btn-small" disabled={loading} onClick={() => onAction('UNMORTGAGE', prop.id)}>
                  Lös in
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default PropertyPanel
