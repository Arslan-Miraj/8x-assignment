-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "whatsappNumber" TEXT NOT NULL,
    "phoneKey" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Customer_storeId_phoneKey_key" ON "Customer"("storeId", "phoneKey");

-- CreateIndex
CREATE INDEX "Customer_storeId_idx" ON "Customer"("storeId");

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill one customer per store and WhatsApp number from existing orders. The latest order wins.
INSERT INTO "Customer" ("id", "storeId", "name", "whatsappNumber", "phoneKey", "address", "createdAt", "updatedAt")
SELECT gen_random_uuid(), "storeId", "customerName", "customerPhone", "phoneKey", "deliveryAddress", "createdAt", CURRENT_TIMESTAMP
FROM (
    SELECT DISTINCT ON ("storeId", "phoneKey")
        "storeId",
        "customerName",
        "customerPhone",
        "phoneKey",
        "deliveryAddress",
        "createdAt"
    FROM (
        SELECT
            "storeId",
            "customerName",
            "customerPhone",
            "deliveryAddress",
            "createdAt",
            CASE
                WHEN regexp_replace("customerPhone", '\D', '', 'g') LIKE '0%'
                    THEN '92' || substr(regexp_replace("customerPhone", '\D', '', 'g'), 2)
                ELSE regexp_replace("customerPhone", '\D', '', 'g')
            END AS "phoneKey"
        FROM "Order"
    ) keyed
    WHERE "phoneKey" <> ''
    ORDER BY "storeId", "phoneKey", "createdAt" DESC
) latest;
