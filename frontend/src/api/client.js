const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error || `Request failed with status ${response.status}`,
      payload?.details || null
    );
  }

  return payload;
}

export const api = {
  health: () => request('/health'),

  getSummary: () => request('/incidents/stats/summary'),

  listIncidents: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== 'all') query.set(key, value);
    });
    const qs = query.toString();
    return request(`/incidents${qs ? `?${qs}` : ''}`);
  },

  createIncident: (data) =>
    request('/incidents', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateIncident: (id, data) =>
    request(`/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  addIncidentNote: (id, data) =>
    request(`/incidents/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteIncident: (id) =>
    request(`/incidents/${id}`, {
      method: 'DELETE',
    }),

  listServices: () => request('/services'),

  createService: (data) =>
    request('/services', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateService: (id, data) =>
    request(`/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteService: (id) =>
    request(`/services/${id}`, {
      method: 'DELETE',
    }),
};
