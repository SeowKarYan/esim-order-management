import express from 'express';
import { createLazadaOrder, createOrder, createShopeeOrder } from './order.service.ts';

const router = express.Router();

router.post('/', createOrder);
router.post('/shopee', createShopeeOrder);
router.post('/lazada', createLazadaOrder);

export default router;