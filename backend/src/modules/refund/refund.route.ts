import express from 'express';
import { refund } from './refund.service.ts';

const router = express.Router();

router.post('/', refund);

export default router;