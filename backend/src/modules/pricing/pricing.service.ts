import type { Request, Response, NextFunction } from "express";
import { db } from "../../prisma/db.ts";
import { updateShopeePricing } from "../integration/shopee/shopee.ts";
import { updateLazadaPricing } from "../integration/lazada/lazada.ts";
const listingVariation = db.sql.public.ListingVariation;

export const updatePricing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { channel, productCode, price } = req.body
        if (!channel && !productCode && !price) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        if (Number(price) < 0) {
            return res.status(400).json({ success: false, message: "Price must be positive value" });
        }

        let foundChannel = await db.orm.public.Channel.where({ name: channel }).first()
        if (!foundChannel) {
            return res.status(404).json({ success: false, message: "Channel not found" });
        }

        let foundProduct = await db.orm.public.Product.where({ productCode }).first()
        if (!foundProduct) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const query = db.raw.sql`
                SELECT "ListingVariation".id, "ListingVariation".price
                FROM "ListingVariation"
                JOIN "Listing" ON "Listing".id = "ListingVariation"."listingId"
                WHERE "ListingVariation"."productId" = ${foundProduct.id} AND "Listing"."channelId" = ${foundChannel.id}
            `
            .returnsRow({ id: listingVariation.columns.id, price: listingVariation.columns.price })
            .build();

        const rows = await db.query(query);

        if (!rows[0]) {
            return res.status(404).json({ success: false, message: "Variation not found" });
        }

        if (channel === "Shopee") {
            await updateShopeePricing()
        } else if (channel === "Lazada") {
            await updateLazadaPricing()
        }

        const data = await db.orm.public.ListingVariation
            .where({ id: rows[0].id })
            .update({ price });

        return res.status(200).json({ success: true, data, message: "Pricing updated successfully" });
    } catch (error) {
        console.error("Error in update pricing", error)
        next(error);
    }
};
