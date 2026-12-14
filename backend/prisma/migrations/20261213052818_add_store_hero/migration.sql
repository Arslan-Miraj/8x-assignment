-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "heroButtonLabel" TEXT,
ADD COLUMN     "heroButtonLabel2" TEXT,
ADD COLUMN     "heroButtonUrl" TEXT,
ADD COLUMN     "heroButtonUrl2" TEXT,
ADD COLUMN     "heroHeading" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "heroSubtext" TEXT NOT NULL DEFAULT '';
