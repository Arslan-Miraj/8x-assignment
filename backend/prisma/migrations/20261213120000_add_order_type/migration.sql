CREATE TYPE "OrderType" AS ENUM ('delivery', 'pickup');

ALTER TABLE "Order"
ADD COLUMN "orderType" "OrderType" NOT NULL DEFAULT 'delivery';
