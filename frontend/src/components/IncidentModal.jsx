import { useEffect, useState } from 'react';

export function IncidentModal({ services, initialData, onClose, onSubmit, submitting }) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    service: initialData?.service?._id || initialData?.service || services[0]?._id || '',
    severity: initialData?.severity || 'high',
    status: initialData?.status || 'investigating',
    assignee: initialData?.assignee || '',
    deploymentRef: initialData?.deploymentRef || '',
    rootCause: initialData?.rootCause || '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 4) next.title = 'Title must be at least 4 characters.';
    if (form.description.trim().length < 8) next.description = 'Description must be at least 8 characters.';
    if (!form.service) next.service = 'Select an affected service.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        assignee: form.assignee.trim() || 'Unassigned',
        deploymentRef: form.deploymentRef.trim(),
        rootCause: form.rootCause.trim(),
      });
    } catch (err) {
      setServerError(err.message || 'Unable to save incident.');
      if (Array.isArray(err.details)) {
        const mapped = {};
        err.details.forEach((d) => {
          mapped[d.field] = d.message;
        });
        setErrors(mapped);
      }
    }
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 id="incident-modal-title" className="modal-title">
              {isEditing ? `Edit ${initialData.code}` : 'Report New Incident'}
            </h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body form-stack">
            {serverError && <div className="form-alert">{serverError}</div>}

            <div className="field">
              <label htmlFor="inc-title">Title</label>
              <input
                id="inc-title"
                className="input"
                placeholder="e.g. Elevated 5xx errors on Auth Gateway"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                autoFocus
              />
              {errors.title && <span className="field-error">{errors.title}</span>}
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="inc-service">Affected Service</label>
                <select
                  id="inc-service"
                  className="select"
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                >
                  <option value="">Select service...</option>
                  {services.map((svc) => (
                    <option key={svc._id} value={svc._id}>
                      {svc.name} ({svc.environment})
                    </option>
                  ))}
                </select>
                {errors.service && <span className="field-error">{errors.service}</span>}
              </div>

              <div className="field">
                <label htmlFor="inc-severity">Severity</label>
                <select
                  id="inc-severity"
                  className="select"
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="inc-status">Status</label>
                <select
                  id="inc-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="investigating">Investigating</option>
                  <option value="identified">Identified</option>
                  <option value="monitoring">Monitoring</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="inc-assignee">Assignee</label>
                <input
                  id="inc-assignee"
                  className="input"
                  placeholder="On-call engineer"
                  value={form.assignee}
                  onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="inc-deploy">Deployment / Commit Ref (optional)</label>
              <input
                id="inc-deploy"
                className="input"
                placeholder="e.g. deploy/api-v2.4.1"
                value={form.deploymentRef}
                onChange={(e) => setForm({ ...form, deploymentRef: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="inc-desc">Impact & Description</label>
              <textarea
                id="inc-desc"
                className="textarea"
                rows={3}
                placeholder="Describe symptoms, affected region, and customer impact..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
              {errors.description && <span className="field-error">{errors.description}</span>}
            </div>

            <div className="field">
              <label htmlFor="inc-root-cause">Root Cause (optional)</label>
              <textarea
                id="inc-root-cause"
                className="textarea"
                rows={2}
                placeholder="Document root cause once identified..."
                value={form.rootCause}
                onChange={(e) => setForm({ ...form, rootCause: e.target.value })}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button id="btn-save-incident" type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
