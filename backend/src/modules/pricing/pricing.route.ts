import express from 'express';
import { updatePricing } from './pricing.service.ts';

const router = express.Router();

router.patch('/', updatePricing);

export default router;