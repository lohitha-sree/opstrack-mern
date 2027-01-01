import { SERVICE_ENVIRONMENTS, SERVICE_HEALTH_STATES } from '../models/Service.js';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { HttpError } from './errorHandler.js';

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validateServicePayload(body, { partial = false } = {}) {
  const details = [];
  const data = {};

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      details.push({ field: 'name', message: 'Name must be between 2 and 80 characters' });
    } else {
      data.name = name;
    }
  }

  if (body.slug !== undefined && body.slug !== '') {
    const slug = slugify(body.slug);
    if (!slug) {
      details.push({ field: 'slug', message: 'Slug must include letters or numbers' });
    } else {
      data.slug = slug;
    }
  } else if (!partial && data.name) {
    data.slug = slugify(data.name);
  }

  if (!partial || body.owner !== undefined) {
    const owner = typeof body.owner === 'string' ? body.owner.trim() : '';
    if (!owner || owner.length > 80) {
      details.push({ field: 'owner', message: 'Owner team is required (max 80 characters)' });
    } else {
      data.owner = owner;
    }
  }

  if (body.environment !== undefined) {
    if (!SERVICE_ENVIRONMENTS.includes(body.environment)) {
      details.push({
        field: 'environment',
        message: `Environment must be one of: ${SERVICE_ENVIRONMENTS.join(', ')}`,
      });
    } else {
      data.environment = body.environment;
    }
  }

  if (body.health !== undefined) {
    if (!SERVICE_HEALTH_STATES.includes(body.health)) {
      details.push({
        field: 'health',
        message: `Health must be one of: ${SERVICE_HEALTH_STATES.join(', ')}`,
      });
    } else {
      data.health = body.health;
    }
  }

  if (body.endpoint !== undefined) {
    if (typeof body.endpoint !== 'string') {
      details.push({ field: 'endpoint', message: 'Endpoint must be a string' });
    } else {
      const endpoint = body.endpoint.trim();
      if (endpoint) {
        try {
          const parsed = new URL(endpoint);
          if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
            details.push({ field: 'endpoint', message: 'Endpoint must be a valid http:// or https:// URL' });
          } else {
            data.endpoint = endpoint;
          }
        } catch {
          details.push({ field: 'endpoint', message: 'Endpoint must be a valid http:// or https:// URL' });
        }
      } else {
        data.endpoint = '';
      }
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      details.push({ field: 'description', message: 'Description must be a string' });
    } else {
      data.description = body.description.trim().slice(0, 300);
    }
  }

  if (details.length > 0) {
    throw new HttpError(400, 'Service validation failed', details);
  }
  return data;
}

export function validateIncidentPayload(body, { partial = false } = {}) {
  const details = [];
  const data = {};

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 4 || title.length > 140) {
      details.push({ field: 'title', message: 'Title must be between 4 and 140 characters' });
    } else {
      data.title = title;
    }
  }

  if (!partial || body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 8 || description.length > 2000) {
      details.push({
        field: 'description',
        message: 'Description must be between 8 and 2000 characters',
      });
    } else {
      data.description = description;
    }
  }

  if (!partial || body.service !== undefined) {
    const service = typeof body.service === 'string' ? body.service.trim() : '';
    if (!service) {
      details.push({ field: 'service', message: 'Affected service is required' });
    } else {
      data.service = service;
    }
  }

  if (body.severity !== undefined) {
    if (!INCIDENT_SEVERITIES.includes(body.severity)) {
      details.push({
        field: 'severity',
        message: `Severity must be one of: ${INCIDENT_SEVERITIES.join(', ')}`,
      });
    } else {
      data.severity = body.severity;
    }
  }

  if (body.status !== undefined) {
    if (!INCIDENT_STATUSES.includes(body.status)) {
      details.push({
        field: 'status',
        message: `Status must be one of: ${INCIDENT_STATUSES.join(', ')}`,
      });
    } else {
      data.status = body.status;
    }
  }

  if (body.assignee !== undefined) {
    if (typeof body.assignee !== 'string') {
      details.push({ field: 'assignee', message: 'Assignee must be a string' });
    } else {
      const assignee = body.assignee.trim();
      data.assignee = assignee ? assignee.slice(0, 80) : 'Unassigned';
    }
  }

  if (body.deploymentRef !== undefined) {
    if (typeof body.deploymentRef !== 'string') {
      details.push({ field: 'deploymentRef', message: 'Deployment reference must be a string' });
    } else {
      data.deploymentRef = body.deploymentRef.trim().slice(0, 64);
    }
  }

  if (body.rootCause !== undefined) {
    if (typeof body.rootCause !== 'string') {
      details.push({ field: 'rootCause', message: 'Root cause must be a string' });
    } else {
      data.rootCause = body.rootCause.trim().slice(0, 1000);
    }
  }

  if (details.length > 0) {
    throw new HttpError(400, 'Incident validation failed', details);
  }
  return data;
}

export function validateNotePayload(body) {
  const details = [];
  const author = typeof body.author === 'string' ? body.author.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!author || author.length > 80) {
    details.push({ field: 'author', message: 'Author name is required (max 80 characters)' });
  }
  if (message.length < 3 || message.length > 1000) {
    details.push({ field: 'message', message: 'Message must be between 3 and 1000 characters' });
  }
  if (body.statusSnapshot !== undefined && !INCIDENT_STATUSES.includes(body.statusSnapshot)) {
    details.push({
      field: 'statusSnapshot',
      message: `Status must be one of: ${INCIDENT_STATUSES.join(', ')}`,
    });
  }

  if (details.length > 0) {
    throw new HttpError(400, 'Timeline update validation failed', details);
  }

  return {
    author,
    message,
    statusSnapshot: body.statusSnapshot,
  };
}
