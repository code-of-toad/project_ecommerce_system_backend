-- CreateTable
CREATE TABLE "_UsedPromotions" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_UsedPromotions_A_fkey" FOREIGN KEY ("A") REFERENCES "Promotion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_UsedPromotions_B_fkey" FOREIGN KEY ("B") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "_UsedPromotions_AB_unique" ON "_UsedPromotions"("A", "B");

-- CreateIndex
CREATE INDEX "_UsedPromotions_B_index" ON "_UsedPromotions"("B");
