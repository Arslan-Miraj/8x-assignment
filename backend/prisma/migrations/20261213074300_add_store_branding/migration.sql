-- AlterTable
ALTER TABLE "Store" ADD COLUMN "faviconUrl" TEXT,
ADD COLUMN "adminName" TEXT NOT NULL DEFAULT '',
ADD COLUMN "adminLogoUrl" TEXT;
