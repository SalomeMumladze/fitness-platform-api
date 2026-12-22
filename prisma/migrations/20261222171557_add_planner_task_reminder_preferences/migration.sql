/*
  Warnings:

  - Added the required column `scheduledDate` to the `planner_recurrences` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "planner_recurrences" ADD COLUMN     "scheduledDate" DATE NOT NULL;

-- AlterTable
ALTER TABLE "planner_tasks" ADD COLUMN     "reminderMinutes" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
