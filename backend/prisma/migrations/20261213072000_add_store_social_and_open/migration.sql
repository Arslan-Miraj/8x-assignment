-- AlterTable
ALTER TABLE "Store" ADD COLUMN "instagramUrl" TEXT,
ADD COLUMN "facebookUrl" TEXT,
ADD COLUMN "tiktokUrl" TEXT,
ADD COLUMN "isOpen" BOOLEAN NOT NULL DEFAULT true;
