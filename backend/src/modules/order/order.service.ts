import type { Request, Response, NextFunction } from "express";
import { db } from "../../prisma/db.ts";
import { createEsimOrder } from "../integration/provider/provider.ts";
import { sendEmail } from "../notification/email.ts";
const listingVariation = db.sql.public.ListingVariation;
const esim = db.sql.public.Esim;
const product = db.sql.public.Product;
const order = db.sql.public.Order;

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { customerName, customerEmail, items, idempotencyKey } = req.body

        if (!idempotencyKey) {
            return res.status(400).json({ success: false, message: "Missing Idempotency Key" });
        }

        const duplicateOrder = await db.orm.public.Order.where({ idempotencyKey }).first()
        if (duplicateOrder) {
            return res.status(200).json({ success: true, data: duplicateOrder, message: "Order created successfully" });
        }

        const channel = await db.orm.public.Channel.where({ name: "Website" }).first()
        if (!channel) {
            return res.status(404).json({ success: false, message: "Channel not found" });
        }

        if (!customerName || !customerEmail) {
            return res.status(400).json({ success: false, message: "Missing Customer Information" });
        }

        if (!items) {
            return res.status(400).json({ success: false, message: "No Order Item Purchased" });
        }

        const pricingConfig = await db.orm.public.PricingConfig.orderBy((pc) => pc.createdAt.desc()).first()
        if (!pricingConfig) {
            return res.status(400).json({ success: false, message: "Pricing Config not configured" });
        }

        let errorMsg = ""
        let orderItem = []
        let subtotal = 0
        let totalNetPrice = 0
        for (const item of items) {
            const { productCode, quantity } = item
            let foundProduct = await db.orm.public.Product
                .where({ productCode })
                .first()
            if (!foundProduct) {
                errorMsg = "Invalid Product Code"
                break
            }
            if (quantity <= 0) {
                errorMsg = "Quantity must be positive value"
                break
            }
            const query = db.raw.sql`
               SELECT "ListingVariation".id, "ListingVariation".price
               FROM "ListingVariation"
               JOIN "Listing" ON "Listing".id = "ListingVariation"."listingId"
               WHERE "ListingVariation"."productId" = ${foundProduct.id} AND "Listing"."channelId" = ${channel.id}
           `
                .returnsRow({ id: listingVariation.columns.id, price: listingVariation.columns.price })
                .build();

            const variation = await db.query(query);
            if (!variation[0]) {
                errorMsg = "Variation not found"
                break
            }

            // if admin override price use override price else using default price
            let sellingPrice = variation[0].price ? variation[0].price : Number(foundProduct.netPrice) * Number(pricingConfig.markup) * Number(pricingConfig.usdToMyrRate)
            subtotal += Number(sellingPrice) * quantity
            let convertedNetPrice = Number(foundProduct.netPrice) * Number(pricingConfig.usdToMyrRate)
            totalNetPrice += convertedNetPrice * quantity
            orderItem.push({
                convertedNetPrice: Number(convertedNetPrice).toFixed(2),
                netPrice: foundProduct.netPrice,
                productId: foundProduct.id,
                quantity,
                sellingPrice: Number(sellingPrice).toFixed(2),
                listingVariationId: variation[0].id,
            })
        }

        if (errorMsg) {
            return res.status(400).json({ success: false, message: errorMsg });
        }

        const data = await db.orm.public.Order.create({
            channelId: channel.id,
            customerName,
            customerEmail,
            subtotal: Number(subtotal).toFixed(2),
            netPrice: Number(totalNetPrice).toFixed(2),
            status: "PAID",
            orderItems: (i) => i.create(orderItem),
            idempotencyKey,
        })

        let esims = []
        const createdOrderItems = await db.orm.public.OrderItem.where({ orderId: data.id }).all()
        for (const createdOrderItem of createdOrderItems) {
            for (let i = 0; i < Number(createdOrderItem.quantity); i++) {
                esims.push({ orderItemId: createdOrderItem.id })
            }
        }

        if (esims.length > 0) {
            await db.orm.public.Esim.createAll(esims)
            const query = db.raw.sql`
               SELECT "Esim".id, "Esim"."channelOrderNo", "Esim"."idempotencyKey", "Product"."productCode"
               FROM "Esim"
               JOIN "OrderItem" ON "Esim"."orderItemId" = "OrderItem"."id"
               JOIN "Product" ON "Product".id = "OrderItem"."productId"
               WHERE "OrderItem"."orderId" = ${data.id}
           `
                .returnsRow({ id: esim.columns.id, channelOrderNo: esim.columns.channelOrderNo, idempotencyKey: esim.columns.idempotencyKey, productCode: product.columns.productCode })
                .build();

            const createdEsims = await db.query(query);

            for (const createdEsim of createdEsims) {
                let param = {
                    productCode: createdEsim.productCode,
                    channelOrderNo: createdEsim.channelOrderNo,
                    idempotencyKey: createdEsim.idempotencyKey
                }
                const orderInfo = await createEsimOrder(param)

                await db.orm.public.Esim
                    .where({ id: createdEsim.id })
                    .update({ orderNo: orderInfo.orderNo });
            }
        }

        return res.status(200).json({ success: true, data, message: "Order created successfully" });
    } catch (error) {
        console.error("Error in create website order", error)
        next(error);
    }
};

export const createShopeeOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {


        return res.status(200).json({ success: true, message: "Shopee order created successfully" });
    } catch (error) {
        console.error("Error in create shopee order", error)
        next(error);
    }
};

export const createLazadaOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {

        return res.status(200).json({ success: true, message: "Lazada order created successfully" });
    } catch (error) {
        console.error("Error in create lazada order", error)
        next(error);
    }
};

export const esimWebhook = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { code, msg, timestamp, sign, data } = req.body

        if (data.eventType === 1) {
            // Order created
            if (code === "0000") {
                await db.orm.public.Esim
                    .where({ channelOrderNo: data.orderInfo.channelOrderNo })
                    .update({
                        orderNo: data.orderInfo.orderNo,
                        iccid: data.orderInfo.iccid,
                        qrCode: data.orderInfo.qrCode,
                        imsi: data.orderInfo.imsi,
                        msisdn: data.orderInfo.msisdn,
                        latestActivationTime: data.orderInfo.latestActivationTime
                    })

                const customerInfoQuery = db.raw.sql`
                   SELECT "Order"."customerEmail", "Order"."customerName"
                   FROM "Order"
                   JOIN "OrderItem" ON "Order"."id" = "OrderItem"."orderId"
                   JOIN "Esim" ON "Esim"."orderItemId" = "OrderItem"."id"
                   WHERE "Esim"."channelOrderNo" = ${data.orderInfo.channelOrderNo}
                `
                    .returnsRow({ customerEmail: order.columns.customerEmail, customerName: order.columns.customerName })
                    .build();

                const customerInfo = await db.query(customerInfoQuery);

                let param = {
                    email: customerInfo[0].customerEmail,
                    name: customerInfo[0].customerName,
                    qr: data.orderInfo.qrCode
                }

                await sendEmail(param)
            }
        } else if (data.eventType === 4) {
            // Profile status changed
        } else if (data.eventType === 5) {
            // Order status changed
            if (code === "0000") {
                for (let i = 0; i < data.data.length; i++) {
                    await db.orm.public.Esim
                        .where({ channelOrderNo: data.data[i].channelOrderNo })
                        .update({
                            orderStatus: data.data[i].orderStatus
                        })
                }
            }
        }
        return res.status(200).json({ code: "0000", msg: "success" });
    } catch (error) {
        console.error("Error in process esim webhook", error)
        return res.status(200).json({ code: "0000", msg: "success" });
    }
};