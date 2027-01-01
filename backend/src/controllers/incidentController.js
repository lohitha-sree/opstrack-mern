import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { assertValidObjectId, HttpError } from '../middleware/errorHandler.js';
import { validateIncidentPayload, validateNotePayload } from '../middleware/validate.js';

/**
 * Generates the next sequential human-readable incident code (e.g. INC-1006)
 * by taking the highest numeric suffix across existing codes, independent of createdAt order.
 */
async function generateIncidentCode() {
  const existing = await Incident.find({}, { code: 1 }).lean();
  let maxNumber = 1000;
  for (const doc of existing) {
    const match = doc?.code?.match(/^INC-(\d+)$/);
    if (match) {
      const num = Number(match[1]);
      if (num > maxNumber) maxNumber = num;
    }
  }
  return `INC-${maxNumber + 1}`;
}

export async function getSummaryStats(_req, res) {
  const [statusBuckets, severityBuckets, serviceHealthBuckets, resolvedDocs] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { status: { $ne: 'resolved' } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Service.aggregate([{ $group: { _id: '$health', count: { $sum: 1 } } }]),
    Incident.find({ status: 'resolved', resolvedAt: { $ne: null } })
      .select('createdAt resolvedAt')
      .lean(),
  ]);

  const byStatus = Object.fromEntries(statusBuckets.map((b) => [b._id, b.count]));
  const openBySeverity = Object.fromEntries(severityBuckets.map((b) => [b._id, b.count]));
  const servicesByHealth = Object.fromEntries(serviceHealthBuckets.map((b) => [b._id, b.count]));

  const total = statusBuckets.reduce((acc, b) => acc + b.count, 0);
  const resolved = byStatus.resolved || 0;
  const open = total - resolved;
  const totalServices = serviceHealthBuckets.reduce((acc, b) => acc + b.count, 0);
  const operationalServices = servicesByHealth.operational || 0;

  let avgResolutionMinutes = null;
  if (resolvedDocs.length > 0) {
    const totalMs = resolvedDocs.reduce(
      (sum, doc) => sum + Math.max(0, new Date(doc.resolvedAt) - new Date(doc.createdAt)),
      0
    );
    avgResolutionMinutes = Math.round(totalMs / resolvedDocs.length / 60000);
  }

  res.json({
    data: {
      total,
      open,
      resolved,
      criticalOpen: openBySeverity.critical || 0,
      avgResolutionMinutes,
      totalServices,
      operationalServices,
      byStatus,
      openBySeverity,
      servicesByHealth,
    },
  });
}

export async function listIncidents(req, res) {
  const { status, severity, service, search } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    if (status === 'open') {
      filter.status = { $ne: 'resolved' };
    } else {
      filter.status = String(status);
    }
  }
  if (severity && severity !== 'all') {
    filter.severity = String(severity);
  }
  if (service && service !== 'all') {
    assertValidObjectId(String(service), 'service filter');
    filter.service = String(service);
  }
  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ code: regex }, { title: regex }, { description: regex }, { assignee: regex }, { deploymentRef: regex }];
  }

  const incidents = await Incident.find(filter)
    .populate('service', 'name slug environment health owner')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ data: incidents });
}

export async function getIncident(req, res) {
  assertValidObjectId(req.params.id, 'incident ID');
  const incident = await Incident.findById(req.params.id)
    .populate('service', 'name slug environment health owner endpoint')
    .lean();

  if (!incident) {
    throw new HttpError(404, 'Incident not found');
  }
  res.json({ data: incident });
}

export async function createIncident(req, res) {
  const validated = validateIncidentPayload(req.body || {});
  assertValidObjectId(validated.service, 'service ID');

  const serviceExists = await Service.findById(validated.service);
  if (!serviceExists) {
    throw new HttpError(404, 'Selected service does not exist');
  }

  const code = await generateIncidentCode();
  const initialStatus = validated.status || 'investigating';

  const incident = await Incident.create({
    ...validated,
    code,
    status: initialStatus,
    resolvedAt: initialStatus === 'resolved' ? new Date() : null,
    timeline: [
      {
        author: validated.assignee && validated.assignee !== 'Unassigned' ? validated.assignee : 'OpsTrack System',
        message: `Incident ${code} logged for ${serviceExists.name} (${validated.severity || 'medium'} severity).`,
        statusSnapshot: initialStatus,
      },
    ],
  });

  if (validated.severity === 'critical' && initialStatus !== 'resolved' && serviceExists.health === 'operational') {
    serviceExists.health = 'degraded';
    await serviceExists.save();
  }

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name slug environment health owner'
  );
  res.status(201).json({ data: populated });
}

export async function updateIncident(req, res) {
  assertValidObjectId(req.params.id, 'incident ID');
  const validated = validateIncidentPayload(req.body || {}, { partial: true });

  if (Object.keys(validated).length === 0) {
    throw new HttpError(400, 'At least one updatable field is required');
  }

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new HttpError(404, 'Incident not found');
  }

  if (validated.service) {
    assertValidObjectId(validated.service, 'service ID');
    const targetService = await Service.findById(validated.service).select('_id');
    if (!targetService) {
      throw new HttpError(404, 'Selected service does not exist');
    }
  }

  const previousStatus = incident.status;
  Object.assign(incident, validated);

  if (validated.status && validated.status !== previousStatus) {
    incident.resolvedAt = validated.status === 'resolved' ? new Date() : null;
    incident.timeline.push({
      author: validated.assignee || incident.assignee || 'On-Call Engineer',
      message: `Status transitioned from ${previousStatus} to ${validated.status}.`,
      statusSnapshot: validated.status,
    });
  }

  await incident.save();

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name slug environment health owner'
  );
  res.json({ data: populated });
}

export async function addIncidentNote(req, res) {
  assertValidObjectId(req.params.id, 'incident ID');
  const note = validateNotePayload(req.body || {});

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new HttpError(404, 'Incident not found');
  }

  const nextStatus = note.statusSnapshot || incident.status;
  if (note.statusSnapshot && note.statusSnapshot !== incident.status) {
    incident.status = note.statusSnapshot;
    incident.resolvedAt = note.statusSnapshot === 'resolved' ? new Date() : null;
  }

  incident.timeline.push({
    author: note.author,
    message: note.message,
    statusSnapshot: nextStatus,
  });

  await incident.save();

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name slug environment health owner'
  );
  res.status(201).json({ data: populated });
}

export async function deleteIncident(req, res) {
  assertValidObjectId(req.params.id, 'incident ID');
  const deleted = await Incident.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new HttpError(404, 'Incident not found');
  }
  res.json({ message: 'Incident deleted', id: deleted._id });
}
