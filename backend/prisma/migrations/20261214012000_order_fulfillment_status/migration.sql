-- Replace accept, reject, and cancel with the fulfillment statuses.
CREATE TYPE "OrderStatus_new" AS ENUM ('new', 'preparing', 'ready_to_pick', 'ready_to_deliver', 'delivered');

ALTER TABLE "Order" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "Order" ALTER COLUMN "status" TYPE "OrderStatus_new" USING (
  CASE
    WHEN "status"::text = 'accepted' THEN 'preparing'
    WHEN "status"::text = 'ready' AND "orderType"::text = 'pickup' THEN 'ready_to_pick'
    WHEN "status"::text = 'ready' THEN 'ready_to_deliver'
    WHEN "status"::text IN ('completed', 'rejected', 'cancelled') THEN 'delivered'
    ELSE "status"::text
  END
)::"OrderStatus_new";

ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'new';

DROP TYPE "OrderStatus";
ALTER TYPE "OrderStatus_new" RENAME TO "OrderStatus";
