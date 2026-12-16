export type Product = {
    productCode: string;
    productName: string;
    productType: string;
    countryCodeList: string;
    netPrice: string;
    usagePeriod: number;
    validityPeriod: number;
    dataLimited: string;
    dataTotal?: number;
    dataUnit?: string;
    highSpeed?: string;
    ruleDesc: string;
    activeType: string;
}

export type Variation = {
    netPrice: number;
    productId: string;
}

export type ListingObject = {
    channelId: number;
    countryCode: string;
    name: string;
    productType: string;
    minPrice: number;
    maxPrice: number;
    data: string[];
    minPeriod: number;
    maxPeriod: number;
    variations: Variation[];
}

export type EsimOrder = {
    productCode: string;
    channelOrderNo: string;
    idempotencyKey: string;
}

export type ProviderGetAccessTokenAPIResponse = {
    code: string;
    msg: string;
    subCode?: string;
    subMsg?: string;
    data: {
        accessToken: string;
        expires: number
    }
}

export type ProviderOrderAPIResponse = {
    code: string;
    msg: string;
    subCode?: string;
    subMsg?: string;
    data: {
        orderNo: string;
    }
}

export type ProviderOrderAPIData = {
    orderNo: string;
}

