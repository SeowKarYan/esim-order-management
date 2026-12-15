import { db } from "./db";
import fs from "fs";
import { parse } from "csv-parse";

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

async function main() {
    const data: any = [];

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