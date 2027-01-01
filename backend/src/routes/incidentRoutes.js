import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  getSummaryStats,
  listIncidents,
  getIncident,
  createIncident,
  updateIncident,
  addIncidentNote,
  deleteIncident,
} from '../controllers/incidentController.js';

const router = Router();

router.get('/stats/summary', asyncHandler(getSummaryStats));
router.get('/', asyncHandler(listIncidents));
router.get('/:id', asyncHandler(getIncident));
router.post('/', asyncHandler(createIncident));
router.patch('/:id', asyncHandler(updateIncident));
router.post('/:id/notes', asyncHandler(addIncidentNote));
router.delete('/:id', asyncHandler(deleteIncident));

export default router;
