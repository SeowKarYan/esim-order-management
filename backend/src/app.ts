import express, { type Express, type Request, type Response, type NextFunction } from 'express';

import listingRoutes from "./modules/listing/listing.route.ts"
import orderRoutes from "./modules/order/order.route.ts"
import pricingRoutes from "./modules/pricing/pricing.route.ts"

const app: Express = express();

// parse requests with a Content-Type of application/json
app.use(express.json());

// Routes
app.use("/api/listing", listingRoutes);
app.use("/api/order", orderRoutes);
app.use("/api/pricing", pricingRoutes);

// Error handling middleware 
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
});

export default app;