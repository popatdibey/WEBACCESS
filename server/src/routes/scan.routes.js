import { Router } from 'express';
import { ScanController } from '../controllers/scan.controller.js';
import { validateUrl } from '../middleware/validateUrl.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/', rateLimiter({ windowMs: 60_000, max: 20 }), validateUrl, ScanController.createScan);
router.get('/', ScanController.listScans);
router.get('/:id', ScanController.getScanById);
router.get('/:id/violations', ScanController.getScanViolations);
router.get('/:id/graph', ScanController.getScanGraph);

export default router;
