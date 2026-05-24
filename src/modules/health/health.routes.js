import { Router } from 'express';
import { getHealth } from './health.service.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json(getHealth());
});

export default router;
