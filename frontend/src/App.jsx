import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { Header } from './components/Header';
import { StatsStrip } from './components/StatsStrip';
import { IncidentList } from './components/IncidentList';
import { IncidentModal } from './components/IncidentModal';
import { IncidentDetail } from './components/IncidentDetail';
import { ServicesView } from './components/ServicesView';
import { Toast } from './components/Toast';
import { exportIncidentsToCsv } from './utils/format';

const INITIAL_FILTERS = {
  search: '',
  status: 'all',
  severity: 'all',
  service: 'all',
};

export function App() {
  const [activeTab, setActiveTab] = useState('incidents');
  const [dbHealthy, setDbHealthy] = useState(false);
  const [stats, setStats] = useState(null);
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  }, []);

  const loadWorkspace = useCallback(async (currentFilters = filters) => {
    setErrorBanner('');
    try {
      const [healthRes, statsRes, servicesRes, incidentsRes] = await Promise.all([
        api.health(),
        api.getSummary(),
        api.listServices(),
        api.listIncidents(currentFilters),
      ]);
      setDbHealthy(healthRes?.database === 'connected');
      setStats(statsRes.data);
      setServices(servicesRes.data);
      setIncidents(incidentsRes.data);
    } catch (err) {
      setDbHealthy(false);
      setErrorBanner(
        err.message || 'Could not reach the OpsTrack API. Ensure backend and MongoDB are running.'
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadWorkspace(filters);
  }, [filters, loadWorkspace]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveIncident = async (payload) => {
    setSubmitting(true);
    try {
      if (editingIncident) {
        const res = await api.updateIncident(editingIncident._id, payload);
        setSelectedIncident(res.data);
        showToast(`Updated ${res.data.code}`);
      } else {
        const res = await api.createIncident(payload);
        setSelectedIncident(res.data);
        showToast(`Created ${res.data.code}`);
      }
      setModalOpen(false);
      setEditingIncident(null);
      await loadWorkspace(filters);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddNote = async (incidentId, notePayload) => {
    const res = await api.addIncidentNote(incidentId, notePayload);
    setSelectedIncident(res.data);
    showToast('Timeline updated');
    await loadWorkspace(filters);
  };

  const handleQuickStatus = async (incidentId, nextStatus) => {
    try {
      const res = await api.updateIncident(incidentId, { status: nextStatus });
      setSelectedIncident(res.data);
      showToast(`${res.data.code} marked ${nextStatus}`);
      await loadWorkspace(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteIncident = async (incident) => {
    try {
      await api.deleteIncident(incident._id);
      setSelectedIncident(null);
      showToast(`Deleted ${incident.code}`);
      await loadWorkspace(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateService = async (payload) => {
    await api.createService(payload);
    showToast(`Added ${payload.name}`);
    await loadWorkspace(filters);
  };

  const handleUpdateServiceHealth = async (serviceId, health) => {
    try {
      await api.updateService(serviceId, { health });
      showToast(`Service health set to ${health}`);
      await loadWorkspace(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteService = async (service) => {
    try {
      await api.deleteService(service._id);
      showToast(`Removed ${service.name}`);
      await loadWorkspace(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dbHealthy={dbHealthy}
        onOpenCreate={() => {
          setEditingIncident(null);
          setModalOpen(true);
        }}
      />

      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {activeTab === 'incidents' ? 'Incident Tracker' : 'Cloud Services'}
            </h1>
            <p className="page-desc">
              {activeTab === 'incidents'
                ? 'Track production incidents, correlate deployment refs, and document resolution timelines.'
                : 'Monitor service health states, ownership, and open incident load across environments.'}
            </p>
          </div>
        </div>

        {errorBanner && (
          <div className="banner-error" role="alert">
            <span>{errorBanner}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadWorkspace(filters)}>
              Retry
            </button>
          </div>
        )}

        <StatsStrip stats={stats} />

        {activeTab === 'incidents' ? (
          <IncidentList
            incidents={incidents}
            services={services}
            filters={filters}
            onFilterChange={handleFilterChange}
            onResetFilters={() => setFilters(INITIAL_FILTERS)}
            onSelectIncident={setSelectedIncident}
            onExportCsv={() => {
              exportIncidentsToCsv(incidents);
              showToast('Exported incident report as CSV');
            }}
            loading={loading}
          />
        ) : (
          <ServicesView
            services={services}
            onCreateService={handleCreateService}
            onUpdateHealth={handleUpdateServiceHealth}
            onDeleteService={handleDeleteService}
          />
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>OpsTrack · MERN Stack (MongoDB, Express.js, React.js, Node.js)</span>
          <span>Built by LohithaSree M for Frigga Cloud Labs challenge</span>
        </div>
      </footer>

      {modalOpen && (
        <IncidentModal
          services={services}
          initialData={editingIncident}
          submitting={submitting}
          onClose={() => {
            setModalOpen(false);
            setEditingIncident(null);
          }}
          onSubmit={handleSaveIncident}
        />
      )}

      {selectedIncident && !modalOpen && (
        <IncidentDetail
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onEdit={() => {
            setEditingIncident(selectedIncident);
            setModalOpen(true);
          }}
          onDelete={handleDeleteIncident}
          onAddNote={handleAddNote}
          onQuickStatus={handleQuickStatus}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}

export default App;
