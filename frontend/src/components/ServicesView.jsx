import { useState } from 'react';
import { formatLabel } from '../utils/format';

export function ServicesView({ services, onCreateService, onUpdateHealth, onDeleteService }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    owner: '',
    environment: 'production',
    health: 'operational',
    endpoint: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Service name must be at least 2 characters.');
    if (!form.owner.trim()) return setError('Owner team is required.');

    setSaving(true);
    try {
      await onCreateService({
        ...form,
        name: form.name.trim(),
        owner: form.owner.trim(),
        endpoint: form.endpoint.trim(),
        description: form.description.trim(),
      });
      setForm({
        name: '',
        owner: '',
        environment: 'production',
        health: 'operational',
        endpoint: '',
        description: '',
      });
      setShowForm(false);
    } catch (err) {
      setError(err.message || 'Unable to register service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Monitored services">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {services.length} registered cloud service(s) tracked in MongoDB.
        </p>
        <button
          id="btn-toggle-service-form"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Cancel' : '+ Add Service'}
        </button>
      </div>

      {showForm && (
        <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 15 }}>Register Monitored Service</h3>
          <form onSubmit={handleSubmit} className="form-stack">
            {error && <div className="form-alert">{error}</div>}
            <div className="form-row">
              <div className="field">
                <label htmlFor="svc-name">Service Name</label>
                <input
                  id="svc-name"
                  className="input"
                  placeholder="e.g. Notification Worker"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="svc-owner">Owner Team</label>
                <input
                  id="svc-owner"
                  className="input"
                  placeholder="e.g. Platform Core"
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="svc-env">Environment</label>
                <select
                  id="svc-env"
                  className="select"
                  value={form.environment}
                  onChange={(e) => setForm({ ...form, environment: e.target.value })}
                >
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                  <option value="development">Development</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="svc-endpoint">Health Endpoint (optional)</label>
                <input
                  id="svc-endpoint"
                  className="input"
                  placeholder="https://service.example.com/health"
                  value={form.endpoint}
                  onChange={(e) => setForm({ ...form, endpoint: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="svc-desc">Description</label>
              <input
                id="svc-desc"
                className="input"
                placeholder="Brief responsibility of this service..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button id="btn-save-service" type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="services-grid">
        {services.map((svc) => (
          <article key={svc._id} className="service-card">
            <div className="service-card-head">
              <div>
                <h3 className="service-name">{svc.name}</h3>
                <span className="service-slug">{svc.slug}</span>
              </div>
              <span className={`badge health-${svc.health}`}>
                <span className="badge-dot" />
                {formatLabel(svc.health)}
              </span>
            </div>

            <p className="service-desc">{svc.description || 'No description provided.'}</p>

            <div className="service-meta">
              <span>
                {svc.owner} · {formatLabel(svc.environment)}
              </span>
              <span className="mono-code">{svc.openIncidents || 0} open</span>
            </div>

            <div className="service-actions">
              <select
                aria-label={`Health status for ${svc.name}`}
                className="select"
                style={{ padding: '5px 8px', fontSize: 12 }}
                value={svc.health}
                onChange={(e) => onUpdateHealth(svc._id, e.target.value)}
              >
                <option value="operational">Operational</option>
                <option value="degraded">Degraded</option>
                <option value="outage">Outage</option>
                <option value="maintenance">Maintenance</option>
              </select>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                title={
                  svc.openIncidents > 0
                    ? 'Cannot delete while linked incidents exist'
                    : 'Delete service'
                }
                onClick={() => onDeleteService(svc)}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
