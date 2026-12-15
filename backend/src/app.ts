import express, { type Express, type Request, type Response, type NextFunction } from 'express';

import listingRoutes from "./modules/listing/listing.route.ts"
import orderRoutes from "./modules/order/order.route.ts"
import pricingRoutes from "./modules/pricing/pricing.route.ts"
import refundRoutes from "./modules/refund/refund.route.ts"
import reportRoutes from "./modules/report/report.route.ts"

const app: Express = express();

// parse requests with a Content-Type of application/json
app.use(express.json());

// Routes
app.use("/api/listing", listingRoutes);
app.use("/api/order", orderRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/refund", refundRoutes);
app.use("/api/report", reportRoutes);

// Error handling middleware 
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
});

export default app;