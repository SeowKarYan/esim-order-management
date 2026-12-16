import type { Request, Response, NextFunction } from "express";
import { db } from "../../prisma/db.ts";

export const refund = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { buyerRefundAmount, txnCreditedAmount, reason, esimId } = req.body

        if (!buyerRefundAmount || !txnCreditedAmount || !esimId) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        if (buyerRefundAmount < 0 || txnCreditedAmount < 0) {
            return res.status(400).json({ success: false, message: "Refund amount must be positive" });
        }

        const pricingConfig = await db.orm.public.PricingConfig.orderBy((pc) => pc.createdAt.desc()).first()
        if (!pricingConfig) {
            return res.status(400).json({ success: false, message: "Pricing is not configured" });
        }

        const foundEsim = await db.orm.public.Esim
            .where({ id: esimId })
            .include("orderItem")
            .include("refunds")
            .first()

        if (!foundEsim) {
            return res.status(404).json({ success: false, message: "e-sim not found" });
        }

        if (foundEsim.refunds.length > 0) {
            return res.status(400).json({ success: false, message: "e-sim already refunded" });
        }

        const refundOrder = await db.orm.public.Order.where({ id: foundEsim.orderItem.orderId }).first()
        if (!refundOrder) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        const data = await db.transaction(async (tx) => {
            const createdRefund = await tx.orm.public.Refund.create({
                buyerRefundAmount: Number(buyerRefundAmount).toFixed(2),
                buyerRefundCurrency: "USD",
                convertedBuyerRefundAmount: Number(buyerRefundAmount * Number(pricingConfig.usdToMyrRate)).toFixed(2),
                txnCreditedAmount,
                txnCreditedCurrency: "USD",
                convertedTxnCreditedAmount: Number(txnCreditedAmount * Number(pricingConfig.usdToMyrRate)).toFixed(2),
                esimId,
                reason: reason ?? null,
            })

            await tx.orm.public.Order
                .where({ id: refundOrder.id })
                .update({ refundAmount: (Number(refundOrder.refundAmount) + Number(createdRefund.convertedTxnCreditedAmount)).toFixed(2) });

            return createdRefund
        })

        return res.status(200).json({
            success: true,
            data,
            message: "Refund created successfully",
        });
    } catch (error) {
        console.error("Error in refund", error)
        next(error);
    }
};