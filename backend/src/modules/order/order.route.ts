import express from 'express';
import { createLazadaOrder, createOrder, createShopeeOrder, esimWebhook } from './order.service.ts';

const router = express.Router();

router.post('/', createOrder);
router.post('/shopee', createShopeeOrder);
router.post('/lazada', createLazadaOrder);
router.post('/esim', esimWebhook);

export default router;