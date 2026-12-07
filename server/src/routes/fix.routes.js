import { Router } from 'express';
import { FixController } from '../controllers/fix.controller.js';

const router = Router();

router.get('/:id', FixController.getFixById);
router.post('/:id/verify', FixController.verifyFixById);

export default router;
