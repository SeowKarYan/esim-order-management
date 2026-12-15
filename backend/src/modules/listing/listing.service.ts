import type { Request, Response, NextFunction } from "express";
import { db } from "../../prisma/db.ts";

export const getListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name } = req.query

        const whereQuery = {
            name: typeof name === 'string' ? name : 'Website'
        };

        const channel = await db.orm.public.Channel.where(whereQuery).first()
        if (!channel) {
            return res.status(404).json({ success: false, message: "Channel not found" });
        }

        const data = await db.orm.public.Listing
            .where({ channelId: channel.id })
            .all()

        return res.status(200).json({ success: true, data, message: "Get Listing successfully" });
    } catch (error) {
        console.error("Error in get listing", error)
        next(error);
    }
};