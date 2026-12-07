import { Router } from 'express';
import { ReviewController } from '../controllers/review.controller.js';

const router = Router();

router.get('/queue', ReviewController.getQueue);
router.post('/:fixId', ReviewController.submitDecision);

export default router;
