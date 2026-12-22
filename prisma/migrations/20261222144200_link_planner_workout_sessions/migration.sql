-- CreateEnum
CREATE TYPE "PlannerTaskType" AS ENUM ('WORKOUT');

-- CreateEnum
CREATE TYPE "PlannerTaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED');

-- AlterTable
ALTER TABLE "workout_sessions" ADD COLUMN     "plannerTaskId" UUID;

-- CreateTable
CREATE TABLE "planner_tasks" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "PlannerTaskType" NOT NULL,
    "status" "PlannerTaskStatus" NOT NULL DEFAULT 'PENDING',
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "scheduledDate" DATE NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "routineId" UUID,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "planner_tasks_userId_scheduledDate_sortOrder_idx" ON "planner_tasks"("userId", "scheduledDate", "sortOrder");

-- CreateIndex
CREATE INDEX "planner_tasks_userId_status_idx" ON "planner_tasks"("userId", "status");

-- CreateIndex
CREATE INDEX "planner_tasks_routineId_idx" ON "planner_tasks"("routineId");

-- CreateIndex
CREATE INDEX "workout_sessions_plannerTaskId_idx" ON "workout_sessions"("plannerTaskId");

-- AddForeignKey
ALTER TABLE "planner_tasks" ADD CONSTRAINT "planner_tasks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_tasks" ADD CONSTRAINT "planner_tasks_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "workout_routines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_plannerTaskId_fkey" FOREIGN KEY ("plannerTaskId") REFERENCES "planner_tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
