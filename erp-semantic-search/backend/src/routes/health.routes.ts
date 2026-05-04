import { Router } from 'express';
import { healthCheck } from '../controllers/health.controller';
import { asyncWrapper } from '../utils/asyncWrapper';

const router = Router();

router.get('/', asyncWrapper(healthCheck));

export default router;
