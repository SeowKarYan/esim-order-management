import fetch from 'node-fetch';
import type { EsimOrder, ProviderGetAccessTokenAPIResponse, ProviderOrderAPIData, ProviderOrderAPIResponse } from '../../../types';

let baseUrl = "https://provider.example.com/openapi"
let access_token = ""

export const createEsimOrder = async (esimOrder: EsimOrder): Promise<ProviderOrderAPIData> => {
    try {
        if (process.env.NODE_ENV === "development") {
            let data = { orderNo: "PV20251121190119280001" }
            return data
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

            const jsonResponse = await res.json() as ProviderOrderAPIResponse

            if (jsonResponse.code === "0000") {
                return jsonResponse.data
            } else {
                throw new Error(jsonResponse.msg);
            }
        }
    } catch (err) {
        console.error(err)
        throw new Error("Failed to create esim order");
    }
}

const getAccessToken = async () => {
    try {
        if (process.env.NODE_ENV === "development") {
            let data = { accessToken: "756e816e8de648a9826e945f7e872bcf", expires: 86400 }
            return data
        } else {
            const body = {
                accountId: "",
                secret: "",
            }

            const res = await fetch(`${baseUrl}/oauth/token`, {
                method: "POST",
                body: JSON.stringify(body)
            })

            const jsonResponse = await res.json() as ProviderGetAccessTokenAPIResponse

            if (jsonResponse.code === "0000") {
                return jsonResponse.data
            } else {
                throw new Error(jsonResponse.msg);
            }
        }
    } catch (err) {
        console.error(err)
        throw new Error("Failed to get access token");
    }
}