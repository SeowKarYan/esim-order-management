import express from 'express';
import { createOrder } from './order.service.ts';

const router = express.Router();

router.post('/', createOrder);

export default router;