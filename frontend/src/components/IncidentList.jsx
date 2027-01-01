import { formatLabel, formatRelativeTime } from '../utils/format';

export function IncidentList({
  incidents,
  services,
  filters,
  onFilterChange,
  onResetFilters,
  onSelectIncident,
  onExportCsv,
  loading,
}) {
  const hasFilters =
    filters.search || filters.status !== 'all' || filters.severity !== 'all' || filters.service !== 'all';

  return (
    <section className="panel" aria-label="Incident list">
      <div className="toolbar">
        <div className="filter-group">
          <div className="search-input-wrap">
            <svg
              className="search-icon"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              id="filter-search"
              type="search"
              className="input search-input"
              placeholder="Search code, title, assignee, deploy..."
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
          </div>

          <select
            id="filter-status"
            className="select filter-select"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="open">Open only</option>
            <option value="investigating">Investigating</option>
            <option value="identified">Identified</option>
            <option value="monitoring">Monitoring</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            id="filter-severity"
            className="select filter-select"
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) => onFilterChange('severity', e.target.value)}
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            id="filter-service"
            className="select filter-select"
            aria-label="Filter by service"
            value={filters.service}
            onChange={(e) => onFilterChange('service', e.target.value)}
          >
            <option value="all">All services</option>
            {services.map((svc) => (
              <option key={svc._id} value={svc._id}>
                {svc.name}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button id="btn-reset-filters" type="button" className="btn btn-ghost btn-sm" onClick={onResetFilters}>
              Clear
            </button>
          )}
        </div>

        <button
          id="btn-export-csv"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onExportCsv}
          disabled={incidents.length === 0}
        >
          Export CSV
        </button>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading incidents from MongoDB...</p>
        </div>
      ) : incidents.length === 0 ? (
        <div className="empty-state">
          <h3>{hasFilters ? 'No incidents match your filters' : 'No incidents recorded yet'}</h3>
          <p>
            {hasFilters
              ? 'Try clearing your search or widening the status and severity filters.'
              : 'Use "+ Report Incident" above to log your first cloud issue.'}
          </p>
          {hasFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onResetFilters}>
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Incident</th>
                <th>Service</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Opened</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr
                  key={inc._id}
                  id={`incident-row-${inc.code}`}
                  onClick={() => onSelectIncident(inc)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectIncident(inc);
                    }
                  }}
                >
                  <td>
                    <span className="mono-code">{inc.code}</span>
                  </td>
                  <td className="incident-title-cell">
                    <div className="incident-row-title">{inc.title}</div>
                    <div className="incident-row-meta">
                      <span>{inc.timeline?.length || 0} update(s)</span>
                      {inc.deploymentRef && <span className="ref-tag">{inc.deploymentRef}</span>}
                    </div>
                  </td>
                  <td>{inc.service?.name || 'Unknown'}</td>
                  <td>
                    <span className={`badge sev-${inc.severity}`}>
                      <span className="badge-dot" />
                      {formatLabel(inc.severity)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge stat-${inc.status}`}>{formatLabel(inc.status)}</span>
                  </td>
                  <td>{inc.assignee || 'Unassigned'}</td>
                  <td>
                    <span className="mono-code">{formatRelativeTime(inc.createdAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
