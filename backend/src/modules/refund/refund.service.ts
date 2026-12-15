import type { Request, Response, NextFunction } from "express";
import { db } from "../../prisma/db.ts";

export const refund = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { amount } = req.body

        return res.status(200).json({ success: true, message: "Refund create successfully" });
    } catch (error) {
        console.error("Error in refund", error)
        next(error);
    }
};
