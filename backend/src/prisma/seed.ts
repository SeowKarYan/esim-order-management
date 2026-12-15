import { db } from "./db";
import fs from "fs";
import { parse } from "csv-parse";
import { formatCountry, formatPeriod, formatProductType } from "../modules/listing/listing";
import type { ListingObject, Product } from "../types";
const product = db.sql.public.Product;

async function createPricingConfig() {
    await db.orm.public.PricingConfig.create({
        markup: "1.5", usdToMyrRate: "4"
    })
}

async function createChannel() {
    const channels = await db.orm.public.Channel.createAll([
        { name: "Website" },
        { name: "Shopee" },
        { name: "Lazada" }
    ])

    let shopeeChannelId = channels.filter(channel => channel.name === "Shopee")[0].id
    let lazadaChannelId = channels.filter(channel => channel.name === "Lazada")[0].id

    await db.orm.public.ChannelRule.createAll([
        { description: "Variations (SKUs) per listing", type: "Variation", value: 50, channelId: shopeeChannelId },
        { description: "Variations (SKUs) per listing", type: "Variation", value: 60, channelId: lazadaChannelId },
        { description: "Price range inside one listing (highest price ÷ lowest price)", type: "Price", value: 7, channelId: shopeeChannelId },
    ])
}

async function saveListingAndVariations(listingObject: ListingObject) {
    if (listingObject.variations.length > 0) {
        const pricingConfig = await db.orm.public.PricingConfig.first()

        if (pricingConfig) {
            let listingVariations = listingObject.variations.map((v) => ({
                price: Number(v.netPrice * Number(pricingConfig.markup) * Number(pricingConfig.usdToMyrRate)).toFixed(2),
                productId: v.productId,
            }))

            await db.orm.public.Listing.create({
                channelId: listingObject.channelId,
                countryCode: listingObject.countryCode,
                name: `${formatCountry(listingObject.countryCode)} ${formatProductType(listingObject.productType)} ${listingObject.data.join("/")} ${formatPeriod(listingObject.minPeriod, listingObject.maxPeriod)}`,
                productType: listingObject.productType,
                listingVariations: (v) =>
                    v.create(listingVariations),
            });
        }
    }
}

async function createListing() {
    const channels = await db.orm.public.Channel.include("channelRules").all()

    const productType = db.raw.sql`
        SELECT "productType", "countryCodeList"
        FROM "Product"
        GROUP BY "productType", "countryCodeList"
    `
        .returnsRow({ productType: product.columns.productType, countryCodeList: product.columns.countryCodeList })
        .build();

    const rows = await db.query(productType);

    for (const channel of channels) {
        for (const row of rows) {

            const products = await db.orm.public.Product
                .where({ productType: row.productType, countryCodeList: row.countryCodeList })
                .orderBy((p) => p.netPrice.asc())
                .all()

            let variationRule;
            let priceRule;
            if (channel.channelRules.length > 0) {
                variationRule = channel.channelRules.find(rule => rule.type === "Variation")
                priceRule = channel.channelRules.find(rule => rule.type === "Price")
            }

            let listingObject: ListingObject = {
                channelId: channel.id,
                countryCode: row.countryCodeList,
                name: `${row.countryCodeList} ${row.productType}`,
                productType: row.productType,
                minPrice: 0,
                maxPrice: 0,
                data: [],
                minPeriod: 0,
                maxPeriod: 0,
                variations: [],
            }

            for (const product of products) {
                let dataPack = product.highSpeed ? product.highSpeed : product.dataTotal && product.dataUnit ? `${product.dataTotal}${product.dataUnit}` : "Unlimited"
                let netPrice = Number(product.netPrice)
                let period = product.usagePeriod

                if (variationRule && listingObject.variations.length + 1 > variationRule.value) {
                    await saveListingAndVariations(listingObject)

                    listingObject = {
                        channelId: channel.id,
                        countryCode: row.countryCodeList,
                        name: `${row.countryCodeList} ${row.productType}`,
                        productType: row.productType,
                        minPrice: netPrice,
                        maxPrice: netPrice,
                        data: [dataPack],
                        minPeriod: period,
                        maxPeriod: period,
                        variations: [{
                            netPrice: netPrice,
                            productId: product.id
                        }],
                    }

                    continue;

                }

                if (priceRule) {
                    if (
                        ((netPrice > listingObject.maxPrice) && (netPrice / listingObject.minPrice) > priceRule.value) ||
                        ((netPrice < listingObject.minPrice) && (listingObject.maxPrice / netPrice) > priceRule.value)
                    ) {
                        await saveListingAndVariations(listingObject)

                        listingObject = {
                            channelId: channel.id,
                            countryCode: row.countryCodeList,
                            name: `${row.countryCodeList} ${row.productType}`,
                            productType: row.productType,
                            minPrice: netPrice,
                            maxPrice: netPrice,
                            data: [dataPack],
                            minPeriod: period,
                            maxPeriod: period,
                            variations: [{
                                netPrice: netPrice,
                                productId: product.id
                            }],
                        }

                        continue;
                    }
                }

                if (listingObject.minPrice === 0 && listingObject.maxPrice === 0) {
                    listingObject.minPrice = netPrice
                    listingObject.maxPrice = netPrice
                } else if (netPrice > listingObject.maxPrice) {
                    listingObject.maxPrice = netPrice
                } else if (netPrice < listingObject.minPrice) {
                    listingObject.minPrice = netPrice
                }

                if (!listingObject.data.includes(dataPack)) {
                    listingObject.data.push(dataPack)
                }

                if (listingObject.minPeriod === 0 && listingObject.maxPeriod === 0) {
                    listingObject.minPeriod = period
                    listingObject.maxPeriod = period
                } else if (period > listingObject.maxPeriod) {
                    listingObject.maxPeriod = period
                } else if (period < listingObject.minPeriod) {
                    listingObject.minPeriod = period
                }

                listingObject.variations.push({
                    netPrice,
                    productId: product.id
                })
            }

            await saveListingAndVariations(listingObject)
        }
    }
}

async function main() {
    const data: Product[] = [];

    fs.createReadStream('./src/prisma/provider-products.csv')
        .pipe(
            parse({
                columns: true,
                skip_empty_lines: true,
                trim: true
            })
        )
        .on('data', (row) => {
            let dataObject = {
                productCode: row.productCode,
                productName: row.productName,
                productType: row.productType,
                countryCodeList: row.countryCodeList,
                netPrice: row.netPrice,
                usagePeriod: row.usagePeriod,
                validityPeriod: row.validityPeriod,
                dataLimited: row.dataLimited,
                dataTotal: row.dataTotal || null,
                dataUnit: row.dataUnit || null,
                highSpeed: row.highSpeed || null,
                ruleDesc: row.ruleDesc,
                activeType: row.activeType,
            }
            data.push(dataObject);
        })
        .on('end', async () => {
            await db.orm.public.Product.createAll(data)
            await createPricingConfig()
            await createChannel()
            await createListing()
            await db.close();
        })
        .on('error', (error) => {
            console.error('CSV parsing error:', error);
        });
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});