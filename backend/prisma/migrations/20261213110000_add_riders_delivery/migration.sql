CREATE TYPE "RiderAvailability" AS ENUM ('available', 'busy', 'inactive');
CREATE TYPE "RiderAccountStatus" AS ENUM ('active', 'inactive');
CREATE TYPE "DeliveryStatus" AS ENUM ('order_confirmed', 'preparing', 'ready_for_pickup', 'picked_up_by_rider', 'out_for_delivery', 'delivered');

CREATE TABLE "Rider" (
  "id" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "profileImageUrl" TEXT,
  "availability" "RiderAvailability" NOT NULL DEFAULT 'available',
  "accountStatus" "RiderAccountStatus" NOT NULL DEFAULT 'active',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Rider_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Rider_id_storeId_key" ON "Rider"("id", "storeId");
CREATE UNIQUE INDEX "Rider_storeId_phone_key" ON "Rider"("storeId", "phone");
CREATE INDEX "Rider_storeId_availability_accountStatus_idx" ON "Rider"("storeId", "availability", "accountStatus");
ALTER TABLE "Rider" ADD CONSTRAINT "Rider_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Order" ADD COLUMN "riderId" TEXT;
ALTER TABLE "Order" ADD COLUMN "deliveryStatus" "DeliveryStatus" NOT NULL DEFAULT 'order_confirmed';
ALTER TABLE "Order" ADD CONSTRAINT "Order_riderId_storeId_fkey" FOREIGN KEY ("riderId", "storeId") REFERENCES "Rider"("id", "storeId") ON DELETE RESTRICT ON UPDATE CASCADE;
