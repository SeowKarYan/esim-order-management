import express from 'express';
import { getListing, getLazadaListing, getShopeeListing } from './listing.service.ts';

const router = express.Router();

router.get('/', getListing);
router.get('/shopee', getShopeeListing);
router.get('/lazada', getLazadaListing);

export default router;