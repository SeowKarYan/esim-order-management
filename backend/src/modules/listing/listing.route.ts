import express from 'express';
import { getListing } from './listing.service.ts';

const router = express.Router();

router.get('/', getListing);

export default router;