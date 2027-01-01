import { useEffect, useState } from 'react';
import { formatLabel, formatTimestamp } from '../utils/format';

export function IncidentDetail({ incident, onClose, onEdit, onDelete, onAddNote, onQuickStatus }) {
  const [author, setAuthor] = useState(incident.assignee !== 'Unassigned' ? incident.assignee : '');
  const [message, setMessage] = useState('');
  const [statusSnapshot, setStatusSnapshot] = useState(incident.status);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setStatusSnapshot(incident.status);
  }, [incident._id, incident.status]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!author.trim()) return setError('Enter your name for the timeline entry.');
    if (message.trim().length < 3) return setError('Update message must be at least 3 characters.');

    setSubmitting(true);
    try {
      await onAddNote(incident._id, {
        author: author.trim(),
        message: message.trim(),
        statusSnapshot,
      });
      setMessage('');
    } catch (err) {
      setError(err.message || 'Could not add timeline update.');
    } finally {
      setSubmitting(false);
    }
  };

  const timeline = [...(incident.timeline || [])].reverse();

  return (
    <div
      className="overlay drawer-mode"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer">
        <div className="modal-header">
          <div>
            <span className="mono-code">{incident.code}</span>
            <h2 id="detail-drawer-title" className="modal-title" style={{ marginTop: 4 }}>
              {incident.title}
            </h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close details">
            Close
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-badges">
            <span className={`badge sev-${incident.severity}`}>
              <span className="badge-dot" />
              {formatLabel(incident.severity)}
            </span>
            <span className={`badge stat-${incident.status}`}>{formatLabel(incident.status)}</span>
            {incident.deploymentRef && <span className="ref-tag">{incident.deploymentRef}</span>}
          </div>

          <div className="detail-section">
            <h3 className="section-heading">Summary</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>{incident.description}</p>
          </div>

          <div className="detail-section">
            <div className="meta-grid">
              <div>
                <div className="meta-label">Service</div>
                <div>{incident.service?.name || 'Unknown'}</div>
              </div>
              <div>
                <div className="meta-label">Assignee</div>
                <div>{incident.assignee || 'Unassigned'}</div>
              </div>
              <div>
                <div className="meta-label">Opened</div>
                <div className="mono-code">{formatTimestamp(incident.createdAt)}</div>
              </div>
              <div>
                <div className="meta-label">Resolved</div>
                <div className="mono-code">{formatTimestamp(incident.resolvedAt)}</div>
              </div>
            </div>

            {incident.rootCause && (
              <div style={{ marginTop: 14 }}>
                <div className="meta-label">Root Cause</div>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                  {incident.rootCause}
                </p>
              </div>
            )}
          </div>

          <div className="detail-section">
            <h3 className="section-heading">Post Timeline Update</h3>
            <form onSubmit={handleNoteSubmit} className="form-stack">
              {error && <div className="form-alert">{error}</div>}
              <div className="form-row">
                <div className="field">
                  <label htmlFor="note-author">Author</label>
                  <input
                    id="note-author"
                    className="input"
                    placeholder="Your name"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="note-status">Status After Update</label>
                  <select
                    id="note-status"
                    className="select"
                    value={statusSnapshot}
                    onChange={(e) => setStatusSnapshot(e.target.value)}
                  >
                    <option value="investigating">Investigating</option>
                    <option value="identified">Identified</option>
                    <option value="monitoring">Monitoring</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="note-message">Update Note</label>
                <textarea
                  id="note-message"
                  className="textarea"
                  rows={2}
                  placeholder="Share triage findings, mitigation, or verification..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                {incident.status !== 'resolved' ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onQuickStatus(incident._id, 'resolved')}
                  >
                    Mark Resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onQuickStatus(incident._id, 'investigating')}
                  >
                    Reopen
                  </button>
                )}
                <button id="btn-post-note" type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? 'Posting...' : 'Post Update'}
                </button>
              </div>
            </form>
          </div>

          <div className="detail-section">
            <h3 className="section-heading">Timeline ({timeline.length})</h3>
            {timeline.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>No timeline updates yet.</p>
            ) : (
              <ul className="timeline-list">
                {timeline.map((item, idx) => (
                  <li key={item._id || idx} className="timeline-item">
                    <div className="timeline-head">
                      <span className="timeline-author">
                        {item.author} · {formatLabel(item.statusSnapshot)}
                      </span>
                      <span className="timeline-time">{formatTimestamp(item.createdAt)}</span>
                    </div>
                    <p className="timeline-msg">{item.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button
            id="btn-delete-incident"
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(incident)}
          >
            Delete Incident
          </button>
          <button id="btn-edit-incident" type="button" className="btn btn-secondary btn-sm" onClick={onEdit}>
            Edit Details
          </button>
        </div>
      </aside>
    </div>
  );
}
