import type { Request, Response, NextFunction } from "express";

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email } = req.body

        return res.status(200).json({ success: true, message: "Order created successfully" });
    } catch (error) {
        console.error("Error in create order", error)
        next(error);
    }
};
