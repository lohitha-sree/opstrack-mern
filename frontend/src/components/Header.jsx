export function Header({ activeTab, onTabChange, dbHealthy, onOpenCreate }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 12h4l3-8 4 16 3-8h4"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">OpsTrack</span>
            <span className="brand-sub">Cloud Incident Console</span>
          </div>
        </div>

        <nav className="topbar-nav" aria-label="Workspace sections">
          <button
            id="nav-incidents"
            type="button"
            className={`nav-tab ${activeTab === 'incidents' ? 'active' : ''}`}
            onClick={() => onTabChange('incidents')}
          >
            Incidents
          </button>
          <button
            id="nav-services"
            type="button"
            className={`nav-tab ${activeTab === 'services' ? 'active' : ''}`}
            onClick={() => onTabChange('services')}
          >
            Services
          </button>
        </nav>

        <div className="topbar-actions">
          <span
            className="db-indicator"
            title={dbHealthy ? 'Express API connected to MongoDB' : 'API or MongoDB unreachable'}
          >
            <span className={`status-dot ${dbHealthy ? 'ok' : 'down'}`} />
            {dbHealthy ? 'MongoDB connected' : 'API offline'}
          </span>
          <button id="btn-report-incident" type="button" className="btn btn-primary" onClick={onOpenCreate}>
            + Report Incident
          </button>
        </div>
      </div>
    </header>
  );
}
