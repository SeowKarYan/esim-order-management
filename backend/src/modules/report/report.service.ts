import type { Request, Response, NextFunction } from "express";
import { db } from "../../prisma/db.ts";

const channel = db.sql.public.Channel;
const order = db.sql.public.Order;

export const getProfitByChannel = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const query = db.raw.sql`
            SELECT
                "Channel".name AS channel,
                COUNT("Order".id)::int AS "orderCount",
                ROUND(COALESCE(SUM(
                    "Order".subtotal
                    - "Order"."discountAmount"
                    - "Order"."refundAmount"
                    - COALESCE("Order"."channelFee", 0)
                    - "Order"."netPrice"
                ), 0), 2) AS profit
            FROM "Channel"
            LEFT JOIN "Order" ON "Order"."channelId" = "Channel".id
            GROUP BY "Channel".id, "Channel".name
            ORDER BY "Channel".name
        `
            .returnsRow({
                channel: channel.columns.name,
                orderCount: order.columns.id,
                profit: order.columns.subtotal,
            })
            .build();

        const results = await db.query(query);
        const data = results.map((row) => ({
            channel: row.channel,
            orderCount: Number(row.orderCount),
            profit: Number(row.profit),
            currency: "MYR",
        }));

        return res.status(200).json({ success: true, data, message: "Profit by channel retrieved successfully" });
    } catch (error) {
        console.error("Error in profit by channel report", error);
        next(error);
    }
};
