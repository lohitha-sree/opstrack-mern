import { formatDuration } from '../utils/format';

export function StatsStrip({ stats }) {
  return (
    <section className="stats-strip" aria-label="Operational summary">
      <div className="stat-cell">
        <div className="stat-label">Open Incidents</div>
        <div className="stat-value-row">
          <span className="stat-value">{stats ? stats.open : '—'}</span>
          <span className="stat-hint">of {stats ? stats.total : '—'} logged</span>
        </div>
      </div>
      <div className="stat-cell">
        <div className="stat-label">Critical Active</div>
        <div className="stat-value-row">
          <span className={`stat-value ${stats?.criticalOpen > 0 ? 'critical' : ''}`}>
            {stats ? stats.criticalOpen : '—'}
          </span>
          <span className="stat-hint">requires immediate triage</span>
        </div>
      </div>
      <div className="stat-cell">
        <div className="stat-label">Avg Resolution Time</div>
        <div className="stat-value-row">
          <span className="stat-value">{stats ? formatDuration(stats.avgResolutionMinutes) : '—'}</span>
          <span className="stat-hint">{stats ? `${stats.resolved} resolved` : ''}</span>
        </div>
      </div>
      <div className="stat-cell">
        <div className="stat-label">Services Operational</div>
        <div className="stat-value-row">
          <span className="stat-value">
            {stats ? `${stats.operationalServices}/${stats.totalServices}` : '—'}
          </span>
          <span className="stat-hint">monitored endpoints</span>
        </div>
      </div>
    </section>
  );
}
