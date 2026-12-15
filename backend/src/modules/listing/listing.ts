export const formatCountry = (countryCodeList: string) => {
    if (countryCodeList === "CN") {
        return "China"
    } else if (countryCodeList === "VN") {
        return "Vietnam"
    } else if (countryCodeList === "HK|MO") {
        return "Hong Kong & Macau"
    } else if (countryCodeList === "TH") {
        return "Thailand"
    } else if (countryCodeList === "SG") {
        return "Singapore"
    }
}

export const formatProductType = (productType: string) => {
    if (productType === "DATA_PACK") {
        return "Data Plan"
    } else if (productType === "DAILY_PACK") {
        return "Daily"
    }
} 

export const formatPeriod = (minPeriod: number, maxPeriod: number) => {
    if(minPeriod === maxPeriod) {
        return `${maxPeriod} Days`
    } else {
        return `${minPeriod} - ${maxPeriod} Days`
    }
}