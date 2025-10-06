/*
  Warnings:

  - You are about to drop the column `user_id` on the `registrations` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[competitor_id,tournament_id,category_id]` on the table `registrations` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `competitor_id` to the `registrations` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "registrations" DROP CONSTRAINT "registrations_user_id_fkey";

-- DropIndex
DROP INDEX "registrations_user_id_tournament_id_category_id_key";

-- AlterTable
ALTER TABLE "registrations" DROP COLUMN "user_id",
ADD COLUMN     "competitor_id" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "registrations_competitor_id_tournament_id_category_id_key" ON "registrations"("competitor_id", "tournament_id", "category_id");

-- AddForeignKey
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
