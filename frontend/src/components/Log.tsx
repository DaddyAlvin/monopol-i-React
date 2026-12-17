import type { LogEntry } from './types'

type LogProps = {
  logs: LogEntry[]
  onRefresh: () => void
}

function Log({ logs, onRefresh }: LogProps) {
  return (
    <section className="mp-panel">
      <div className="mp-row">
        <h2>Händelselogg ({logs.length} rader)</h2>
        <button className="mp-btn mp-btn-small" onClick={onRefresh}>
          Uppdatera nu
        </button>
      </div>

      <div className="mp-log" aria-live="polite">
        {logs.length === 0 ? (
          <p>Inga loggar att visa ännu.</p>
        ) : (
          <ul className="mp-list">
            {[...logs].reverse().map((log, index) => (
              <li key={index}>
                {log.level ? `[${log.level}] ` : ''}
                {log.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default Log
