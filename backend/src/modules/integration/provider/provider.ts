import fetch from 'node-fetch';
import type { EsimOrder } from '../../../types';

let baseUrl = "https://provider.example.com/openapi"
let access_token = ""

export const createEsimOrder = async (esimOrder: EsimOrder) => {
    try {
        if (process.env.NODE_ENV = "development") {
            return true
        } else {
            const headers = {
                "Content-Type": "application/json",
                Authorization: `Bearer ${access_token}`
            }

            const body = {
                productCode: esimOrder.productCode,
                channelOrderNo: esimOrder.channelOrderNo,
                idempotencyKey: esimOrder.idempotencyKey
            }

            const res = await fetch(`${baseUrl}/eSIMApi/v2/order/create`, {
                method: "POST",
                headers,
                body: JSON.stringify(body)
            })

            const jsonResponse = await res.json()

            return jsonResponse
        }
    } catch (err) {
        console.error(err)
        throw new Error("Failed to create esim order");
    }
}