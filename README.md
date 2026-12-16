# eSIM Order Management

A TypeScript API for organizing an eSIM provider catalogue into sales-channel listings, handling website orders, and tracking channel profitability. Marketplace and provider integrations are currently represented by stubs where credentials or a complete integration are unavailable.

## Technology choices

- **Node.js and TypeScript** provide a single language across the backend, with native TypeScript execution through Node's `--watch` development command.
- **Express** framework for handling HTTP requests and RESTful APIs for the listing, pricing, order, refund, and report routes.
- **PostgreSQL 15+ and Prisma ORM 8** provide relational constraints for products, listings, orders, eSIMs, and refunds. The project uses Prisma's contract-based ORM packages; the schema is `backend/src/prisma/contract.prisma`.
- **CSV Parse** streams the provider catalogue CSV into the seed process.

## Database structure

The schema separates the upstream product catalogue from channel-specific listings and purchase activity:

| Model | Purpose |
|---|---|
| `Product` | One provider SKU and its country code(s), type (`DAILY_PACK` or `DATA_PACK`), provider USD cost, data and validity attributes. |
| `Channel` | Sales channel (Website, Shopee, and Lazada). |
| `ChannelRule` | Per-channel listing constraints, including maximum variation count and (for Shopee) maximum price ratio. |
| `Listing` | A channel-specific shop listing, grouped by `countryCode` and `productType`. |
| `ListingVariation` | A purchasable variation in a listing, linked to exactly one `Product`. An optional `price` stores a channel-specific override; otherwise the default price is derived from product cost and `PricingConfig`. |
| `PricingConfig` | Configurable markup and USD-to-MYR conversion rate. |
| `Order` | Channel order, idempotency key, status, channel fee, and aggregate refund amount. |
| `OrderItem` | Quantity and price/cost snapshots for a product purchased in an order, linked to its listing variation. |
| `Esim` | One eSIM per purchased unit, including provider identifiers, activation state, and QR/LPA-related fields. |
| `Refund` | Refund details associated with an eSIM. Buyer refund and provider credit amounts are stored separately. |

Important relationships: a channel has many listings and orders; a listing has many `ListingVariation` rows; each variation references one provider product; an order has many order items; an order item can have multiple eSIMs to represent quantity; and each eSIM can have refund records. Foreign keys restrict deletion of products/orders that are in use, while deleting a channel or listing cascades to its rules or variations.

## Listing grouping

The seed creates listings independently for each channel. It groups products by the provider's `countryCodeList` and `productType`, so for example Thailand daily passes and Thailand data plans are separate groups. Each provider product becomes one `ListingVariation`, linked to its `Product`.

Products within each country/type group are sorted by ascending provider `netPrice` before creating variations. This gives a predictable low-to-high price order and lets the grouping process split listings at channel limits:

- **Shopee:** at most 50 variations per listing and no more than a 7:1 highest-to-lowest provider-cost ratio.
- **Lazada:** at most 60 variations per listing; the seed has no configured price-range limit.
- **Website:** no variation-count or price-range rule is configured.

When a channel's variation limit is reached, the next product starts a new listing. For Shopee, a new listing is also started before including a product that would exceed the 7:1 price ratio. Listings are named using the country, product type, represented data allowance(s), and validity period range.

## Analytical report

The selected report is **profit by channel**, available at `GET /api/report/profit/channel`. It returns each channel, order count, and profit in MYR. The current calculation is:

```text
subtotal - discountAmount - refundAmount - channelFee - netPrice
```

This view helps compare which channel can get more order count and most people are using. It also can compare the channel charge fee and profit.

## Setup

Prerequisites: Node.js with native TypeScript support (Node.js 22.18+ recommended), npm, and PostgreSQL 15 or newer.

From a clean checkout:

1. Create a PostgreSQL database and user.
2. Install backend dependencies:

   ```sh
   cd backend
   npm i
   ```

3. Create `.env` in the `backend` directory:

   ```dotenv
   DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/esim_order_management"
   NODE_ENV=development
   PORT=3000
   ```

4. Initialize the database and seed the catalogue:

   ```sh
   npm run db:init
   npm run db:seed
   ```

   The seed reads `backend/src/prisma/provider-products.csv`, imports products, creates the default pricing configuration (1.5 markup and 4 MYR per USD), creates Website/Shopee/Lazada channels and their rules, then generates listings and variations. Run it against a newly initialized/empty database; it is not designed to be safely re-run because product codes are unique.

5. Start the API:

   ```sh
   npm run dev
   ```

The API listens on `PORT`. `npm start` starts it without watch mode. The database connection is read from `DATABASE_URL` by both the app and Prisma configuration.

## API routes

| Method | Route | Current behavior |
|---|---|---|
| `GET` | `/api/listing?name=Website` | Lists listings for a channel (defaults to Website). |
| `PATCH` | `/api/pricing` | Updates a product variation's price for a channel. |
| `POST` | `/api/order` | Creates a Website order with an idempotency key, order-item and customer information |
| `POST` | `/api/order/shopee` | Shopee webhook |
| `POST` | `/api/order/lazada` | Lazada webhook |
| `POST` | `/api/order/esim` | Esim Provider webhook |
| `POST` | `/api/refund` | Refund order |
| `GET` | `/api/report/profit/channel` | Returns the profit-by-channel report described above. |

## Assumptions and next steps

### Assumptions

- Shopee and Lazada order notifications will be delivered to webhook endpoints. Polling mechanism will be added in the future.
- Provider cost is denominated in USD; the current default selling price is `netPrice × markup × USD-to-MYR rate`. An override is stored per channel-specific variation.
- The seed's channel rule values represent the applicable marketplace constraints: Shopee 50 SKUs and a 7× price range; Lazada 60 SKUs with no price-range cap; website unrestricted.
- Marketplace and provider credentials are not available in this project, so external API operations need authenticated adapters and cannot be verified against live systems.

### What I would do next with more time

1. Implement marketplace webhook validation and scheduled polling/reconciliation to recover missed callbacks.
2. Integrate with Shopee and Lazada API to publish listings and push price changes.
3. Handle the order settlement fee from Shopee and Lazada