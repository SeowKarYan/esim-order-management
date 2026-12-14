import type { Request, Response, NextFunction } from "express";

export const getListing = async (req: Request, res: Response, next: NextFunction) => {
    try {

        return res.status(200).json({ success: true, message: "Order created successfully" });
    } catch (error) {
        console.error("Error in create order", error)
        next(error);
    }
};

export const getShopeeListing = async (req: Request, res: Response, next: NextFunction) => {
    try {

        return res.status(200).json({ success: true, message: "Order created successfully" });
    } catch (error) {
        console.error("Error in create order", error)
        next(error);
    }
};

export const getLazadaListing = async (req: Request, res: Response, next: NextFunction) => {
    try {

        return res.status(200).json({ success: true, message: "Order created successfully" });
    } catch (error) {
        console.error("Error in create order", error)
        next(error);
    }
};