/*
  Warnings:

  - Added the required column `citizenshipNumber` to the `Applicant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fatherName` to the `Applicant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `grandfatherName` to the `Applicant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `motherName` to the `Applicant` table without a default value. This is not possible if the table is not empty.
  - Made the column `email` on table `Applicant` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Applicant" ADD COLUMN     "citizenshipNumber" TEXT NOT NULL,
ADD COLUMN     "fatherName" TEXT NOT NULL,
ADD COLUMN     "grandfatherName" TEXT NOT NULL,
ADD COLUMN     "motherName" TEXT NOT NULL,
ALTER COLUMN "email" SET NOT NULL;
