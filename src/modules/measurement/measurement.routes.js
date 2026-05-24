import { Router } from 'express';
import * as measurementController from './measurement.controller.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', measurementController.index);
router.get('/stats', measurementController.stats);
router.get('/new', measurementController.showNew);
router.post('/', measurementController.create);
router.get('/:id', measurementController.show);
router.post('/:id/update', measurementController.update);
router.post('/:id/delete', measurementController.destroy);

export default router;
