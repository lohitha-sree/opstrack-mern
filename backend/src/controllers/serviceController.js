import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { assertValidObjectId, HttpError } from '../middleware/errorHandler.js';
import { validateServicePayload } from '../middleware/validate.js';

export async function listServices(req, res) {
  const filter = {};
  if (req.query.environment) filter.environment = String(req.query.environment);
  if (req.query.health) filter.health = String(req.query.health);

  const [services, openCounts] = await Promise.all([
    Service.find(filter).sort({ name: 1 }).lean(),
    Incident.aggregate([
      { $match: { status: { $ne: 'resolved' } } },
      { $group: { _id: '$service', openIncidents: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(openCounts.map((item) => [String(item._id), item.openIncidents]));

  const payload = services.map((service) => ({
    ...service,
    openIncidents: countMap.get(String(service._id)) || 0,
  }));

  res.json({ data: payload });
}

export async function getService(req, res) {
  assertValidObjectId(req.params.id, 'service ID');
  const service = await Service.findById(req.params.id).lean();
  if (!service) {
    throw new HttpError(404, 'Service not found');
  }
  const openIncidents = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'resolved' },
  });
  res.json({ data: { ...service, openIncidents } });
}

export async function createService(req, res) {
  const validated = validateServicePayload(req.body || {});
  const service = await Service.create(validated);
  res.status(201).json({ data: service });
}

export async function updateService(req, res) {
  assertValidObjectId(req.params.id, 'service ID');
  const validated = validateServicePayload(req.body || {}, { partial: true });

  if (Object.keys(validated).length === 0) {
    throw new HttpError(400, 'At least one updatable field is required');
  }

  const service = await Service.findByIdAndUpdate(req.params.id, validated, {
    new: true,
    runValidators: true,
  });

  if (!service) {
    throw new HttpError(404, 'Service not found');
  }

  res.json({ data: service });
}

export async function deleteService(req, res) {
  assertValidObjectId(req.params.id, 'service ID');
  const linkedIncidents = await Incident.countDocuments({ service: req.params.id });
  if (linkedIncidents > 0) {
    throw new HttpError(
      409,
      `Cannot delete service with ${linkedIncidents} linked incident(s). Remove or reassign them first.`
    );
  }

  const deleted = await Service.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new HttpError(404, 'Service not found');
  }
  res.json({ message: 'Service deleted', id: deleted._id });
}
