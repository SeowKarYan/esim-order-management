import express from 'express';
import { getProfitByChannel } from './report.service.ts';

const router = express.Router();

router.get('/profit/channel', getProfitByChannel);

export default router;