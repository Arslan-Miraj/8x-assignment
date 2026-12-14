-- CreateTable
CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "parentId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Collection_storeId_isActive_sortOrder_idx" ON "Collection"("storeId", "isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_id_storeId_key" ON "Collection"("id", "storeId");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_storeId_slug_key" ON "Collection"("storeId", "slug");

-- AddForeignKey
ALTER TABLE "Collection" ADD CONSTRAINT "Collection_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Collection" ADD CONSTRAINT "Collection_parentId_storeId_fkey" FOREIGN KEY ("parentId", "storeId") REFERENCES "Collection"("id", "storeId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Collection" ADD CONSTRAINT "Collection_parent_not_self" CHECK ("parentId" IS NULL OR "parentId" <> "id");

CREATE FUNCTION "collection_parent_has_no_cycle"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  current_parent text;
BEGIN
  IF NEW."parentId" IS NULL THEN
    RETURN NEW;
  END IF;

  current_parent := NEW."parentId";
  WHILE current_parent IS NOT NULL LOOP
    IF current_parent = NEW."id" THEN
      RAISE EXCEPTION 'A collection cannot be its own parent or create a circular hierarchy';
    END IF;
    SELECT "parentId" INTO current_parent
    FROM "Collection"
    WHERE "id" = current_parent AND "storeId" = NEW."storeId";
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "Collection_prevent_cycle"
BEFORE INSERT OR UPDATE OF "parentId", "storeId" ON "Collection"
FOR EACH ROW
EXECUTE FUNCTION "collection_parent_has_no_cycle"();
