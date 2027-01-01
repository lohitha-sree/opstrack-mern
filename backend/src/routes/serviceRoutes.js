import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';

const router = Router();

router.get('/', asyncHandler(listServices));
router.get('/:id', asyncHandler(getService));
router.post('/', asyncHandler(createService));
router.patch('/:id', asyncHandler(updateService));
router.delete('/:id', asyncHandler(deleteService));

export default router;
